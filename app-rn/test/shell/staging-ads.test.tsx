import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { type ReactNode, useEffect } from 'react';

import { DesignHarness } from '../support/design-harness';
import { FakeCrashReporter } from '../support/fake-crash-reporter';
import { createRecordingServer, jsonResponse } from '../support/fake-server';

import { type AppError, OfflineError, UnexpectedError } from '@/core/api/app-error';
import { createApiClient } from '@/core/api/client';
import { fixedClock } from '@/core/clock/clock';
import type { Ads, BannerAdProps, RewardedAds } from '@/core/platform/ads';
import { MOCK_BANNER_HEIGHT, MOCK_REWARDED_SECONDS } from '@/shell/staging-ads/mock-ads';
import { createStagingAds } from '@/shell/staging-ads/staging-ads';

/** 띄운 창에서 시스템 뒤로 가기를 누릅니다. */
let mockBack: () => void = () => undefined;
jest.mock('react-native/Libraries/Modal/Modal', () => ({
  __esModule: true,
  default: ({ onRequestClose, children }: { onRequestClose: () => void; children: ReactNode }) => {
    mockBack = onRequestClose;
    return children;
  },
}));

const NOW = new Date('2026-11-04T01:02:03Z');
const CLOSE = 'mock-rewarded.close';

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

function open(
  options: {
    /** 실제 배너의 결과. 숫자는 온 광고의 높이입니다. */
    banner?: number | AppError | null;
    load?: RewardedAds['load'];
    answer?: () => Response;
  } = {},
) {
  const { banner = null, load = () => Promise.resolve(null) } = options;
  const { answer = () => jsonResponse({}) } = options;
  const real: Ads = {
    Banner: ({ onLoad, onFail }: BannerAdProps) => {
      useEffect(() => {
        if (typeof banner === 'number') onLoad(banner);
        else onFail(banner);
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);
      return null;
    },
    rewarded: { load },
  };
  const server = createRecordingServer(answer);
  const reporter = new FakeCrashReporter();
  const api = createApiClient({ baseUrl: 'http://localhost', fetch: server.send });
  const ads = createStagingAds({ real, api, clock: fixedClock(NOW), reporter });
  return { ads, server, reporter };
}

describe('배너', () => {
  async function showBanner(banner: number | AppError | null) {
    const { ads } = open({ banner });
    const onLoad = jest.fn();
    const onFail = jest.fn();
    await render(
      <DesignHarness>
        <ads.Banner width={360} onLoad={onLoad} onFail={onFail} />
      </DesignHarness>,
    );
    return { onLoad, onFail };
  }

  test('실제 광고가 오면 그대로 씁니다', async () => {
    const { onLoad } = await showBanner(57);
    expect(onLoad.mock.calls).toEqual([[57]]);
    expect(screen.queryByTestId('mock-banner')).toBeNull();
  });

  test('볼 광고가 없으면 "모의 광고"라고 보이고 읽히는 배너입니다', async () => {
    const { onLoad, onFail } = await showBanner(null);
    expect(onLoad.mock.calls).toEqual([[MOCK_BANNER_HEIGHT]]);
    expect(onFail).not.toHaveBeenCalled();
    expect(screen.getByText('모의 광고')).toBeTruthy();
    expect(screen.getByLabelText('모의 광고')).toBeTruthy();
  });

  test('연결이 끊겼으면 실제처럼 실패합니다', async () => {
    const { onFail } = await showBanner(new OfflineError());
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mock-banner')).toBeNull();
  });
});

describe('보상형 광고', () => {
  const reward = { adUnit: 'unit-1', item: 'reward-1' };
  async function showRewarded(options: Parameters<typeof open>[0] = {}) {
    const opened = open(options);
    const { Overlay } = opened.ads;
    if (!Overlay) throw new Error('모의 광고를 띄울 자리가 없습니다');
    await render(
      <DesignHarness>
        <Overlay />
      </DesignHarness>,
    );
    const ad = await opened.ads.rewarded.load('account');
    if (!ad) throw new Error('광고가 없습니다');
    let result: ReturnType<typeof ad.show> | undefined;
    await act(() => {
      result = ad.show();
    });
    return { ...opened, result };
  }
  const wait = async (seconds: number) => {
    for (let passed = 0; passed < seconds; passed += 1) {
      await act(() => jest.advanceTimersByTimeAsync(1000));
    }
  };

  test('실제 광고를 받지 못하면 모의 광고를 띄웁니다', async () => {
    await showRewarded({ load: () => Promise.reject(new UnexpectedError(new Error('0'))) });
    expect(screen.getByText('모의 광고')).toBeTruthy();
    expect(screen.getByText(String(MOCK_REWARDED_SECONDS))).toBeTruthy();
  });

  test('연결이 끊겼으면 실제처럼 실패합니다', async () => {
    const { ads } = open({ load: () => Promise.reject(new OfflineError()) });
    await expect(ads.rewarded.load('account')).rejects.toBeInstanceOf(OfflineError);
  });

  test('끝까지 보고 닫으면 SSV와 같은 값을 staging server에 보냅니다(D101 ④)', async () => {
    const { result, server } = await showRewarded();
    await wait(MOCK_REWARDED_SECONDS);
    await fireEvent.press(screen.getByTestId(CLOSE));
    await expect(result).resolves.toMatchObject({ kind: 'earned' });
    expect(screen.queryByTestId(CLOSE)).toBeNull();
    const [request] = server.requests;
    expect(request?.method).toBe('POST');
    expect(request?.url).toBe('http://localhost/test/v1/billing/rewarded-ad');
    expect(await request?.json()).toEqual({
      transactionId: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown,
      adUnit: 'staging-mock',
      rewardItem: 'insight',
      timestamp: NOW.getTime(),
    });
  });

  test('실제 광고를 끝까지 봐도 그 광고의 값을 보냅니다', async () => {
    const { ads, server } = open({
      load: () => Promise.resolve({ show: () => Promise.resolve({ kind: 'earned', reward }) }),
    });
    await (await ads.rewarded.load('account'))?.show();
    expect(await server.requests[0]?.json()).toMatchObject({
      adUnit: 'unit-1',
      rewardItem: 'reward-1',
    });
  });

  test('보내지 못하면 보고하고 결과는 그대로입니다', async () => {
    const { ads, reporter } = open({
      load: () => Promise.resolve({ show: () => Promise.resolve({ kind: 'earned', reward }) }),
      answer: () => {
        throw new TypeError('network');
      },
    });
    await expect((await ads.rewarded.load('account'))?.show()).resolves.toMatchObject({
      kind: 'earned',
    });
    expect(reporter.errors).toHaveLength(1);
  });

  test('끝나기 전에 닫거나 뒤로 가면 보상이 없습니다', async () => {
    const closed = await showRewarded();
    await wait(MOCK_REWARDED_SECONDS - 1);
    await fireEvent.press(screen.getByTestId(CLOSE));
    await expect(closed.result).resolves.toEqual({ kind: 'dismissed' });
    expect(closed.server.requests).toEqual([]);
    await screen.unmount();

    const backed = await showRewarded();
    await act(() => {
      mockBack();
    });
    await expect(backed.result).resolves.toEqual({ kind: 'dismissed' });
  });

  test('닫기 버튼에 이름이 있습니다', async () => {
    await showRewarded();
    expect(screen.getByLabelText('닫기')).toBeTruthy();
  });
});
