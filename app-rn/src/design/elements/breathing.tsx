import { type ReactNode, useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { breatheOpacity } from '../interaction/frames';
import { patterns } from '../interaction/patterns';

/**
 * 자식 전체에 먹 숨쉬기(`loading.breathe`)를 입힙니다. 투명도만 바뀌므로 동작 줄이기에서도 같습니다.
 */
export function Breathing({
  index = 0,
  style,
  children,
}: {
  /** 줄 순서. 줄마다 150ms씩 늦습니다. */
  index?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const cycle = useSharedValue(0);
  useEffect(() => {
    const timing = {
      duration: patterns.loadingBreathe.duration * 2,
      easing: Easing.linear,
      reduceMotion: ReduceMotion.Never,
    };
    cycle.value = withRepeat(withTiming(1, timing), -1, false, undefined, ReduceMotion.Never);
    return () => {
      cancelAnimation(cycle);
    };
  }, [cycle]);
  const breathing = useAnimatedStyle(() => ({ opacity: breatheOpacity(cycle.value, index) }));
  return (
    // 자식이 있으면 겹친 부분이 비치지 않게 한 덩어리로 흐립니다(Android).
    <Animated.View
      needsOffscreenAlphaCompositing={children !== undefined}
      style={[style, breathing]}
    >
      {children}
    </Animated.View>
  );
}
