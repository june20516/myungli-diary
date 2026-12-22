import { use, useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { ReaderGroupName } from '../../elements/reader-group';
import { seep } from '../../interaction/frames';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { PatternView } from '../../interaction/pattern-view';
import { space } from '../../tokens/gen/tokens';
import { useSeep } from '../feedback/seep-presence';

import { frameSurface, FrameTopLine } from './frame-surface';

import { useMessages } from '@/core/l10n/messages-context';
import { type BannerAd, BannerAdContext } from '@/core/platform/ads';

/** 배너 자리의 위아래 여백(`ad-banner` `parts`). 위에는 선의 두께를 더합니다. */
export const adBanner = { paddingY: space.s4 } as const;

const FRAME_HEIGHT = frameSurface.topLine + adBanner.paddingY * 2;

/** 이어서 실패할 때마다 다음 요청까지 기다리는 시간. 마지막 값에서 멈춥니다(#1345). */
const SECOND = 1000;
export const bannerRetryDelays = [30 * SECOND, 60 * SECOND, 120 * SECOND, 300 * SECOND] as const;

/**
 * 탭 첫 화면 아래의 배너 광고 자리(`ad-banner`, D53). 광고가 올 때까지, 또 광고가 없으면 자리를 잡지 않습니다.
 * 광고가 오거나 꺼지면 높이가 함께 자라고 줄어듭니다.
 */
export function AdBanner({
  isEnabled,
  onVisibleChange,
}: {
  /** 광고 동의를 받았고 광고 제거 기간이 아닌지. */
  isEnabled: boolean;
  /** 자리를 차지하기 시작하거나 다 사라졌을 때. */
  onVisibleChange?: ((isVisible: boolean) => void) | undefined;
}) {
  const Ad = use(BannerAdContext);
  const { adBannerLabel } = useMessages();
  const { reduceMotion } = useMotionPrefs();
  const [adHeight, setAdHeight] = useState<number>();
  const isLoaded = adHeight !== undefined;
  const { isMounted, frame, shown } = useSeep({
    present: isEnabled && isLoaded,
    isInstant: reduceMotion,
    onGone: () => {
      setAdHeight(undefined);
    },
  });

  useLayoutEffect(() => {
    onVisibleChange?.(isMounted);
    // 부르는 쪽이 매번 새 함수를 주어도 바뀐 때만 알립니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted]);

  const height = FRAME_HEIGHT + (adHeight ?? 0);
  const grown = useAnimatedStyle(() => ({ height: seep(shown.value) * height }));
  if (!Ad || (!isEnabled && !isMounted)) return null;
  return (
    <Animated.View
      testID="ad-banner"
      {...(!isMounted && hiddenFromReader)}
      style={[styles.clip, isMounted ? grown : styles.collapsed]}
    >
      {/* 광고 화면은 OS가 따로 그려 흐릴 수 없으므로 투명도만 바꿉니다. */}
      <PatternView frame={frame} style={styles.banner}>
        <ReaderGroupName label={adBannerLabel} />
        <FrameTopLine />
        <LoadingAd Ad={Ad} onLoad={setAdHeight} />
      </PatternView>
    </Animated.View>
  );
}

/** 광고를 불러오고, 실패하면 기다렸다가 다시 불러옵니다. 떼면 횟수도 처음부터 셉니다. */
function LoadingAd({ Ad, onLoad }: { Ad: BannerAd; onLoad: (height: number) => void }) {
  const { width } = useWindowDimensions();
  const [failures, setFailures] = useState(0);
  const [isWaiting, setIsWaiting] = useState(false);

  useEffect(() => {
    if (!isWaiting) return;
    const delay = bannerRetryDelays[Math.min(failures, bannerRetryDelays.length) - 1];
    const timer = setTimeout(() => {
      setIsWaiting(false);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [isWaiting, failures]);

  if (isWaiting) return null;
  return (
    <Ad
      width={Math.trunc(width)}
      onLoad={onLoad}
      onFail={() => {
        setFailures((count) => count + 1);
        setIsWaiting(true);
      }}
    />
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  collapsed: { height: 0 },
  banner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingTop: frameSurface.topLine + adBanner.paddingY,
    paddingBottom: adBanner.paddingY,
  },
});
