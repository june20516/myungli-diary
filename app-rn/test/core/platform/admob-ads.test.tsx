import { act, render, screen } from '@testing-library/react-native';
import mobileAds, { AdsConsent, RewardedAd as SdkRewardedAd } from 'react-native-google-mobile-ads';

import { FakeCrashReporter } from '../../support/fake-crash-reporter';

import { OfflineError, UnexpectedError } from '@/core/api/app-error';
import { BANNER_TIMEOUT_MS, createAdMobAds } from '@/core/platform/admob-ads';

interface BannerProps {
  unitId: string;
  size: string;
  width: number;
  onAdLoaded: (size: { width: number; height: number }) => void;
  onAdFailedToLoad: (error: Error) => void;
}

/** 화면에 있는 SDK 배너가 받은 값. */
let mockBanner: BannerProps | null = null;

jest.mock('react-native-google-mobile-ads', () => {
  const sdk = { initialize: jest.fn() };
  return {
    __esModule: true,
    default: () => sdk,
    AdEventType: { CLOSED: 'closed', ERROR: 'error' },
    RewardedAdEventType: { LOADED: 'rewarded_loaded', EARNED_REWARD: 'rewarded_earned_reward' },
    BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' },
    AdsConsent: { requestInfoUpdate: jest.fn(), getConsentInfo: jest.fn() },
    BannerAd: (props: BannerProps) => {
      mockBanner = props;
      return null;
    },
    RewardedAd: { createForAdRequest: jest.fn() },
  };
});

/* eslint-disable @typescript-eslint/unbound-method */
const initialize = jest.mocked(mobileAds().initialize);
const requestInfoUpdate = jest.mocked(AdsConsent.requestInfoUpdate);
const getConsentInfo = jest.mocked(AdsConsent.getConsentInfo);
const createForAdRequest = jest.mocked(SdkRewardedAd.createForAdRequest);
/* eslint-enable @typescript-eslint/unbound-method */

const TEST_BANNER = 'ca-app-pub-3940256099942544/9214589741';
const TEST_REWARDED = 'ca-app-pub-3940256099942544/5224354917';

const loadError = (reason: string) => Object.assign(new Error('SDK의 설명'), { reason });

/** 보상형 광고의 대역. 이벤트는 시험이 냅니다. */
class FakeRewarded {
  private readonly listeners = new Map<string, (payload?: unknown) => void>();
  readonly destroy = jest.fn();
  readonly show = jest.fn(() => Promise.resolve());
  constructor(private readonly onLoad: (ad: FakeRewarded) => void) {}
  addAdEventListener(type: string, listener: (payload?: unknown) => void) {
    this.listeners.set(type, listener);
  }
  emit(type: string, payload?: unknown) {
    this.listeners.get(type)?.(payload);
  }
  load() {
    this.onLoad(this);
  }
}

let reporter: FakeCrashReporter;
beforeEach(() => {
  jest.useFakeTimers();
  mockBanner = null;
  reporter = new FakeCrashReporter();
  jest.spyOn(console, 'info').mockImplementation(() => undefined);
  initialize.mockReset().mockResolvedValue([]);
  requestInfoUpdate.mockReset().mockResolvedValue({} as never);
  createForAdRequest.mockReset();
  allowAds(true);
});
afterEach(() => {
  jest.useRealTimers();
});

const allowAds = (canRequestAds: boolean) =>
  getConsentInfo.mockReset().mockResolvedValue({ canRequestAds } as never);
const open = (reportsAll = false) =>
  createAdMobAds({ platform: 'android', isTest: true, reportsAll, reporter });
const wait = (ms = 0) => act(() => jest.advanceTimersByTimeAsync(ms));

async function openBanner(ads = open()) {
  const onLoad = jest.fn();
  const onFail = jest.fn();
  await render(<ads.Banner width={360} onLoad={onLoad} onFail={onFail} />);
  await wait();
  return { onLoad, onFail };
}
const sdkBanner = () => {
  if (!mockBanner) throw new Error('SDK 배너가 없습니다');
  return mockBanner;
};

function answerRewarded(onLoad: (ad: FakeRewarded) => void) {
  const ad = new FakeRewarded(onLoad);
  createForAdRequest.mockReturnValue(ad as unknown as SdkRewardedAd);
  return ad;
}
const filled = (ad: FakeRewarded) => {
  ad.emit('rewarded_loaded');
};

describe('준비', () => {
  test('동의 정보를 새로 받은 뒤 SDK를 켜고, 실행마다 한 번만 합니다(#1345)', async () => {
    const order: string[] = [];
    requestInfoUpdate.mockImplementation(() => {
      order.push('consent');
      return Promise.resolve({} as never);
    });
    initialize.mockImplementation(() => {
      order.push('initialize');
      return Promise.resolve([]);
    });
    answerRewarded(filled);
    const ads = open();
    await openBanner(ads);
    await ads.rewarded.load('account');
    expect(order).toEqual(['consent', 'initialize']);
  });

  test('동의 정보를 받지 못하면 지난 실행의 동의로 정합니다', async () => {
    requestInfoUpdate.mockRejectedValue(new Error('UMP'));
    await openBanner();
    expect(sdkBanner().unitId).toBe(TEST_BANNER);
  });

  test('켜지 못하면 보고하고, 다음에 다시 켭니다', async () => {
    initialize.mockRejectedValueOnce(new Error('init'));
    answerRewarded(filled);
    const ads = open();
    await expect(ads.rewarded.load('account')).resolves.toBeNull();
    expect(reporter.errors).toEqual([{ errorType: 'SdkFailure', code: 'ads.initialize' }]);
    await expect(ads.rewarded.load('account')).resolves.not.toBeNull();
    expect(initialize).toHaveBeenCalledTimes(2);
  });

  test('광고를 요청할 수 없는 동의 상태면 부르지 않습니다', async () => {
    allowAds(false);
    const ads = open();
    const { onFail } = await openBanner(ads);
    expect(onFail.mock.calls).toEqual([[null]]);
    expect(mockBanner).toBeNull();
    await expect(ads.rewarded.load('account')).resolves.toBeNull();
    expect(createForAdRequest).not.toHaveBeenCalled();
  });
});

describe('배너', () => {
  test('화면 폭의 일반 고정형을 요청하고, 오면 높이를 알립니다(F-033)', async () => {
    const { onLoad } = await openBanner();
    expect(sdkBanner()).toMatchObject({
      unitId: TEST_BANNER,
      size: 'ANCHORED_ADAPTIVE_BANNER',
      width: 360,
    });
    await act(() => {
      sdkBanner().onAdLoaded({ width: 360, height: 57 });
    });
    expect(onLoad).toHaveBeenCalledWith(57);
  });

  test('볼 광고가 없으면 null, 연결 오류면 OfflineError이고 둘 다 보고하지 않습니다', async () => {
    const { onFail } = await openBanner();
    sdkBanner().onAdFailedToLoad(loadError('no-fill'));
    sdkBanner().onAdFailedToLoad(loadError('network-error'));
    expect(onFail.mock.calls).toEqual([[null], [expect.any(OfflineError)]]);
    expect(reporter.errors).toEqual([]);
  });

  test('그 밖의 실패는 까닭을 보고합니다', async () => {
    const { onFail } = await openBanner();
    sdkBanner().onAdFailedToLoad(loadError('invalid-request'));
    expect(onFail.mock.calls).toEqual([[null]]);
    expect(reporter.errors).toEqual([
      { errorType: 'SdkFailure', code: 'ads.banner.invalid_request' },
    ]);
  });

  test('staging은 볼 광고가 없는 것까지 보고합니다(#741)', async () => {
    await openBanner(open(true));
    sdkBanner().onAdFailedToLoad(loadError('no-fill'));
    expect(reporter.errors).toEqual([{ errorType: 'SdkFailure', code: 'ads.banner.no_fill' }]);
  });

  test('답이 없으면 기다리다 실패로 봅니다(#1345)', async () => {
    const { onFail } = await openBanner();
    await wait(BANNER_TIMEOUT_MS - 1);
    expect(onFail).not.toHaveBeenCalled();
    await wait(1);
    expect(onFail.mock.calls).toEqual([[null]]);
    expect(reporter.errors).toEqual([{ errorType: 'SdkFailure', code: 'ads.banner.no_response' }]);
  });

  test('보이던 광고를 새 광고로 바꾸지 못해도 그대로 둡니다(#1820)', async () => {
    const { onFail } = await openBanner();
    await act(() => {
      sdkBanner().onAdLoaded({ width: 360, height: 57 });
    });
    sdkBanner().onAdFailedToLoad(loadError('no-fill'));
    await wait(BANNER_TIMEOUT_MS);
    expect(onFail).not.toHaveBeenCalled();
  });

  test('준비하는 사이 떼면 아무것도 알리지 않습니다', async () => {
    let allow: () => void = () => undefined;
    requestInfoUpdate.mockReturnValue(
      new Promise((resolve) => {
        allow = () => {
          resolve({} as never);
        };
      }),
    );
    allowAds(false);
    const { onFail } = await openBanner();
    await screen.unmount();
    allow();
    await wait();
    expect(onFail).not.toHaveBeenCalled();
  });
});

describe('보상형 광고', () => {
  const load = async (ads = open()) => {
    const ad = await ads.rewarded.load('account-1');
    if (!ad) throw new Error('광고가 없습니다');
    return ad;
  };

  test('보상을 받을 계정을 담아 요청합니다', async () => {
    answerRewarded(filled);
    await load();
    expect(createForAdRequest).toHaveBeenCalledWith(TEST_REWARDED, {
      serverSideVerificationOptions: { userId: 'account-1' },
    });
  });

  test('보상을 받고 닫으면 광고 단위와 보상 항목을 줍니다(D101 ④)', async () => {
    const sdk = answerRewarded(filled);
    const result = (await load()).show();
    sdk.emit('rewarded_earned_reward', { type: 'insight', amount: 1 });
    sdk.emit('closed');
    await expect(result).resolves.toEqual({
      kind: 'earned',
      reward: { adUnit: TEST_REWARDED, item: 'insight' },
    });
    expect(sdk.destroy).toHaveBeenCalledTimes(1);
  });

  test('보상을 받기 전에 닫으면 dismissed입니다', async () => {
    const sdk = answerRewarded(filled);
    const result = (await load()).show();
    sdk.emit('closed');
    await expect(result).resolves.toEqual({ kind: 'dismissed' });
  });

  test('보이지 못하면 failed입니다', async () => {
    const sdk = answerRewarded(filled);
    sdk.show.mockRejectedValue(new Error('show'));
    await expect((await load()).show()).resolves.toEqual({
      kind: 'failed',
      error: expect.any(UnexpectedError) as unknown,
    });
  });

  test('볼 광고가 없으면 null이고, 연결 오류는 던집니다', async () => {
    const sdk = answerRewarded((ad) => {
      ad.emit('error', loadError('no-fill'));
    });
    await expect(open().rewarded.load('account-1')).resolves.toBeNull();
    expect(sdk.destroy).toHaveBeenCalledTimes(1);
    answerRewarded((ad) => {
      ad.emit('error', loadError('network-error'));
    });
    await expect(open().rewarded.load('account-1')).rejects.toBeInstanceOf(OfflineError);
    expect(reporter.errors).toEqual([]);
  });
});
