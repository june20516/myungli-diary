import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';
import { View } from 'react-native';

import {
  advanceTime,
  animatedStyle,
  DesignHarness,
  flatStyle,
} from '../../../support/design-harness';

import { type BannerAdProps, BannerAdContext } from '@/core/platform/ads';
import { AdBanner, adBanner } from '@/design/components/frame/ad-banner';
import { BottomBar } from '@/design/components/frame/bottom-bar';
import { BackdropHost, frameSurface } from '@/design/components/frame/frame-surface';
import type { MotionPrefs } from '@/design/interaction/motion-prefs';
import { lightColors } from '@/design/tokens/gen/tokens';

const HIDDEN = { includeHiddenElements: true };
const SECOND = 1000;
const AD_HEIGHT = 50;
const FULL_HEIGHT = AD_HEIGHT + adBanner.paddingY * 2 + frameSurface.topLine;

/** 처음 `failures`번은 실패하는 광고. */
let failures = 0;
const requested = jest.fn();
const disposed = jest.fn();
function FakeAd({ width, onLoad, onFail }: BannerAdProps) {
  useEffect(() => {
    requested(width);
    if (requested.mock.calls.length > failures) onLoad(AD_HEIGHT);
    else onFail(null);
    return () => {
      disposed();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <View accessible accessibilityLabel="광고 내용" />;
}

beforeEach(() => {
  jest.useFakeTimers();
  failures = 0;
  requested.mockClear();
  disposed.mockClear();
});
afterEach(() => {
  jest.useRealTimers();
});

const slot = () => screen.queryByTestId('ad-banner', HIDDEN);
const heightOf = () => {
  const element = slot();
  return element ? (animatedStyle(element).height as number) : 0;
};

test('틀에 비치는 화면은 투명한 곳이 없게 화면 바탕을 깝니다', async () => {
  await render(
    <DesignHarness>
      <BackdropHost behind={null}>{null}</BackdropHost>
    </DesignHarness>,
  );
  expect(flatStyle(screen.getByTestId('frame-backdrop')).backgroundColor).toBe(lightColors.bgBase);
});

describe('AdBanner', () => {
  const banner = (isEnabled: boolean) => (
    <DesignHarness>
      <BannerAdContext value={FakeAd}>
        <AdBanner isEnabled={isEnabled} />
      </BannerAdContext>
    </DesignHarness>
  );

  test('꺼져 있으면 자리도 요청도 없습니다', async () => {
    await render(banner(false));
    expect(slot()).toBeNull();
    expect(requested).not.toHaveBeenCalled();
  });

  test('광고가 오면 자리가 0에서 광고, 여백, 선까지 자랍니다', async () => {
    await render(banner(true));
    await advanceTime(100);
    expect(heightOf()).toBeGreaterThan(0);
    expect(heightOf()).toBeLessThan(FULL_HEIGHT);
    await advanceTime(1000);
    expect(heightOf()).toBe(58.5);
    expect(screen.getByLabelText('광고')).toBeOnTheScreen();
    expect(screen.getByLabelText('광고 내용')).toBeOnTheScreen();
  });

  test('광고가 없으면 자리를 잡지 않고 읽지도 않습니다', async () => {
    failures = 1;
    await render(banner(true));
    await advanceTime(500);
    expect(heightOf()).toBe(0);
    expect(screen.queryByLabelText('광고')).toBeNull();
  });

  test('꺼지면 줄어들며 사라진 뒤 광고를 놓고, 다시 켜지면 새로 불러옵니다', async () => {
    await render(banner(true));
    await advanceTime(1000);
    await screen.rerender(banner(false));
    await advanceTime(100);
    expect(heightOf()).toBeGreaterThan(0);
    expect(heightOf()).toBeLessThan(FULL_HEIGHT);
    expect(disposed).not.toHaveBeenCalled();
    await advanceTime(1000);
    expect(slot()).toBeNull();
    expect(disposed).toHaveBeenCalledTimes(1);
    await screen.rerender(banner(true));
    await advanceTime(1000);
    expect(requested).toHaveBeenCalledTimes(2);
    expect(heightOf()).toBe(FULL_HEIGHT);
  });

  const wait = (ms: number) =>
    act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });

  test('실패하면 간격을 늘려 다시 시도하고, 광고가 오면 멈춥니다(#1345)', async () => {
    failures = 5;
    await render(banner(true));
    expect(requested).toHaveBeenCalledTimes(1);
    for (const [index, seconds] of [30, 60, 120, 300, 300].entries()) {
      await wait((seconds - 1) * SECOND);
      expect(requested).toHaveBeenCalledTimes(index + 1);
      await wait(SECOND);
      expect(requested).toHaveBeenCalledTimes(index + 2);
    }
    await advanceTime(1000);
    expect(heightOf()).toBe(FULL_HEIGHT);
    await wait(600 * SECOND);
    expect(requested).toHaveBeenCalledTimes(6);
  });

  test('꺼지면 다시 시도하지 않고, 켜지면 바로 부르고 첫 간격부터 셉니다', async () => {
    failures = 3;
    await render(banner(true));
    await wait(30 * SECOND);
    expect(requested).toHaveBeenCalledTimes(2);
    await screen.rerender(banner(false));
    await wait(600 * SECOND);
    expect(requested).toHaveBeenCalledTimes(2);
    await screen.rerender(banner(true));
    expect(requested).toHaveBeenCalledTimes(3);
    await wait(30 * SECOND);
    expect(requested).toHaveBeenCalledTimes(4);
  });
});

describe('BottomBar', () => {
  const onHeightChange = jest.fn();
  const bar = ({ hasAdSlot = true, canShowAds = true } = {}, prefs: Partial<MotionPrefs> = {}) => (
    <DesignHarness prefs={prefs}>
      <BannerAdContext value={FakeAd}>
        <BottomBar
          selected="today"
          onSelect={() => undefined}
          hasAdSlot={hasAdSlot}
          canShowAds={canShowAds}
          onHeightChange={onHeightChange}
        />
      </BannerAdContext>
    </DesignHarness>
  );
  /** 틀 위끝의 선이 배너에 있는지. 접힌 배너의 선은 보이지 않으므로 세지 않습니다. */
  const lineOwners = () =>
    screen.getAllByTestId('frame-top-line', HIDDEN).flatMap(({ parent }) => {
      for (let node = parent; node; node = node.parent) {
        if (node.props.testID === 'ad-banner') return heightOf() > 0 ? ['배너'] : [];
      }
      return ['탭'];
    });

  test('배너가 오면 선은 배너 위에 하나이고 바탕도 하나입니다', async () => {
    await render(bar());
    await advanceTime(1000);
    expect(lineOwners()).toEqual(['배너']);
    expect(screen.getAllByTestId('frame-blur')).toHaveLength(1);
  });

  test.each([
    ['배너 자리가 없는 화면', { hasAdSlot: false }, 0],
    ['광고를 보이지 않을 때', { canShowAds: false }, 0],
    ['광고가 없을 때', {}, 1],
  ])('%s이면 선은 탭 위에 하나', async (_, props, failed) => {
    failures = failed;
    await render(bar(props));
    await advanceTime(1000);
    expect(lineOwners()).toEqual(['탭']);
  });

  test.each([false, true])(
    '광고가 꺼지면 선이 탭 위로 돌아옵니다(움직임 줄이기 %s)',
    async (reduceMotion) => {
      await render(bar({}, { reduceMotion }));
      await advanceTime(1000);
      await screen.rerender(bar({ canShowAds: false }, { reduceMotion }));
      await advanceTime(reduceMotion ? 50 : 1000);
      expect(slot()).toBeNull();
      expect(lineOwners()).toEqual(['탭']);
    },
  );

  test('투명도 줄이기면 불투명한 바탕에 흐림이 없습니다', async () => {
    await render(bar());
    expect(flatStyle(screen.getByTestId('frame-surface')).backgroundColor).toBe(lightColors.barBg);
    await screen.rerender(bar({}, { reduceTransparency: true }));
    expect(screen.queryByTestId('frame-blur')).toBeNull();
    expect(flatStyle(screen.getByTestId('frame-surface')).backgroundColor).toBe(
      lightColors.bgSheet,
    );
  });

  test('전체 높이가 바뀌면 알립니다', async () => {
    await render(bar());
    await fireEvent(screen.getByTestId('bottom-bar'), 'layout', {
      nativeEvent: { layout: { height: 164.5 } },
    });
    expect(onHeightChange).toHaveBeenLastCalledWith(164.5);
  });
});
