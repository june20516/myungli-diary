import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '../theme/theme';

import { standard } from './frames';
import { linearTiming } from './linear-timing';
import { useMotionPrefs } from './motion-prefs';
import { patternDuration, patterns, patternValues } from './patterns';

/**
 * 초점 테두리(`focus.ring`). 부모를 덮어 그립니다. 초점이 없을 때의 가는 선까지 테두리로 쓰는 자리는
 * `restsVisible`을 켭니다.
 */
export function FocusRing({
  isFocused,
  restsVisible = false,
  borderRadius,
  testID,
}: {
  isFocused: boolean;
  restsVisible?: boolean;
  borderRadius: number;
  testID?: string;
}) {
  const { colors } = useTheme();
  const duration = patternDuration(patterns.focusRing, useMotionPrefs());
  const [isVisible, setIsVisible] = useState(false);
  if (isFocused && !isVisible) setIsVisible(true);
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withTiming(isFocused ? 1 : 0, linearTiming(duration), (finished) => {
      if (finished && !isFocused) scheduleOnRN(setIsVisible, false);
    });
  }, [isFocused, duration, shown]);

  const [thin, thick] = patternValues.focus.width;
  const ring = useAnimatedStyle(() => {
    const v = standard(shown.value);
    return {
      borderWidth: thin + (thick - thin) * v,
      borderColor: interpolateColor(v, [0, 1], [colors.line, colors.actionPrimary]),
    };
  });
  if (!isVisible && !restsVisible) return null;
  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius }, ring]}
    />
  );
}
