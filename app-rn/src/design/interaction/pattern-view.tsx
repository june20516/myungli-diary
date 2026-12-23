import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { TargetBlur } from '../../../modules/target-blur';

import type { Frame } from './frames';

const AnimatedBlur = Animated.createAnimatedComponent(TargetBlur);

export interface PatternViewProps {
  testID?: string | undefined;
  /** `useDerivedValue`로 만든 지금 모습(`frames.ts`). */
  frame: SharedValue<Frame>;
  /** 흐림을 쓰는 패턴인지. 도중에 바꾸면 자식이 새로 그려집니다. */
  blurs?: boolean;
  /** 겹친 자식을 한 장으로 합친 뒤 투명도를 입힐지(Android). 아니면 자식마다 따로 비칩니다. */
  isOneLayer?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/** 패턴의 지금 모습을 자식에 입힙니다. 이동은 자기 크기에 대한 비율입니다. */
export function PatternView({
  frame,
  blurs = false,
  isOneLayer = false,
  testID,
  style,
  children,
}: PatternViewProps) {
  const moved = useAnimatedStyle(() => {
    const { opacity, scaleX, scaleY, shiftX, shiftY } = frame.value;
    return {
      opacity,
      transform: [
        { translateX: `${String(shiftX * 100)}%` },
        { translateY: `${String(shiftY * 100)}%` },
        { scaleX },
        { scaleY },
      ],
    };
  });
  const blurred = useAnimatedProps(() => ({ sigma: frame.value.blur }));
  return (
    <Animated.View
      testID={testID}
      needsOffscreenAlphaCompositing={isOneLayer}
      style={[style, moved]}
    >
      {blurs ? (
        <AnimatedBlur animatedProps={blurred} sigma={0} style={styles.fill}>
          {children}
        </AnimatedBlur>
      ) : (
        children
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ fill: { flexGrow: 1, flexShrink: 1 } });
