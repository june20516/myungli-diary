import {
  type ComponentRef,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '../theme/theme';
import { transparent } from '../theme/transparent';

import { inkFrame, inkRadius } from './frames';
import { linearTiming } from './linear-timing';
import { useMotionPrefs } from './motion-prefs';
import { type MotionMode, motionModeOf, patterns, patternValues } from './patterns';

/** 누른 채 이만큼 넘게 움직이면 누름이 아니라 밀기로 봅니다. */
const PRESS_SLOP = 18;

/** 그려진 `View`. 위치를 재거나 초점을 옮길 때 씁니다. */
export type ViewHandle = ComponentRef<typeof View>;

export interface InkPressableProps extends Omit<PressableProps, 'children' | 'style' | 'ref'> {
  /** 얼룩 색. 그 컴포넌트의 글자색을 줍니다. 없으면 본문색입니다. */
  inkColor?: string;
  /** 얼룩을 자를 모서리 반경. 누르는 요소 자신의 반경과 같게 줍니다. 한쪽만 둥글면 그 모서리만 줍니다. */
  borderRadius?: number | InkCorners;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  ref?: Ref<ViewHandle>;
}

type InkCorners = Pick<
  ViewStyle,
  'borderStartStartRadius' | 'borderStartEndRadius' | 'borderEndStartRadius' | 'borderEndEndRadius'
>;

/** 누름 하나가 만든 얼룩. */
interface Splash {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly isReleased: boolean;
}

/**
 * 먹 번짐(`press.ink`)이 나는 누름. 앱의 모든 누름은 이것을 씁니다. 누른 채 밀면 누르지 않은 것입니다.
 *
 * 얼룩은 별도 층에서만 잘리므로, 요소 밖으로 나가는 꼬리표는 잘리지 않습니다.
 */
export function InkPressable({
  inkColor,
  borderRadius = 0,
  style,
  children,
  ref,
  onPress,
  onPressIn,
  onPressOut,
  ...props
}: InkPressableProps) {
  const { colors } = useTheme();
  const mode = motionModeOf(patterns.pressInk, useMotionPrefs());
  const box = useRef<ViewHandle>(null);
  const [splash, setSplash] = useState<Splash | null>(null);
  useImperativeHandle<ViewHandle | null, ViewHandle | null>(ref, () => box.current, []);

  const start = useRef({ pageX: 0, pageY: 0 });
  const isDragged = useRef(false);

  const press = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    start.current = { pageX, pageY };
    isDragged.current = false;
    // 누른 자리는 안쪽 자식 기준으로 올 수 있어, 화면 위치에서 이 요소의 자리를 뺍니다.
    box.current?.measure((_x, _y, width, height, left, top) => {
      const origin = { x: pageX - left, y: pageY - top };
      setSplash((last) => ({
        id: (last?.id ?? 0) + 1,
        ...origin,
        radius: inkRadius({ width, height }, origin),
        isReleased: false,
      }));
    });
    onPressIn?.(event);
  };

  const releaseInk = () => {
    setSplash((current) => current && { ...current, isReleased: true });
  };

  const drag = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    const distance = Math.hypot(pageX - start.current.pageX, pageY - start.current.pageY);
    if (isDragged.current || distance <= PRESS_SLOP) return;
    isDragged.current = true;
    releaseInk();
  };

  return (
    <Pressable
      ref={box}
      accessibilityRole="button"
      {...props}
      style={style}
      onPress={
        onPress &&
        ((event) => {
          if (!isDragged.current) onPress(event);
        })
      }
      onPressIn={press}
      onPressMove={drag}
      onPressOut={(event) => {
        // RN은 놓을 때 `onPress`를 바로 이어서 부릅니다. 그 뒤에 지워야 스크린리더의 누름만 남습니다.
        queueMicrotask(() => {
          isDragged.current = false;
        });
        releaseInk();
        onPressOut?.(event);
      }}
    >
      {children}
      {splash && (
        <View
          pointerEvents="none"
          style={[styles.layer, typeof borderRadius === 'number' ? { borderRadius } : borderRadius]}
        >
          <Ink
            key={splash.id}
            splash={splash}
            mode={mode}
            color={inkColor ?? colors.textPrimary}
            onFaded={(id) => {
              setSplash((current) => (current?.id === id ? null : current));
            }}
          />
        </View>
      )}
    </Pressable>
  );
}

function Ink({
  splash: { id, x, y, radius, isReleased },
  mode,
  color,
  onFaded,
}: {
  splash: Splash;
  mode: MotionMode;
  color: string;
  onFaded: (id: number) => void;
}) {
  const grow = useSharedValue(0);
  const release = useSharedValue(0);

  useEffect(() => {
    grow.value = withTiming(1, linearTiming(patterns.pressInk.duration));
  }, [grow]);

  useEffect(() => {
    if (!isReleased) return;
    release.value = withTiming(1, linearTiming(patternValues.ink.release.duration), (finished) => {
      if (finished) scheduleOnRN(onFaded, id);
    });
    // `onFaded`는 그릴 때마다 새로 오지만 하는 일이 같아, 뗄 때의 것을 씁니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReleased, release, id]);

  const spread = useAnimatedStyle(() => {
    const { scale, opacity } = inkFrame({ grow: grow.value, release: release.value }, mode);
    return { opacity, transform: [{ scale }] };
  });

  if (mode === 'opacity-only') {
    return (
      <Animated.View
        testID="press-ink"
        style={[StyleSheet.absoluteFill, { backgroundColor: color }, spread]}
      />
    );
  }
  return (
    <Animated.View
      testID="press-ink"
      style={[
        styles.stain,
        {
          left: x - radius,
          top: y - radius,
          width: radius * 2,
          height: radius * 2,
          backgroundImage: stainGradient(color),
        },
        spread,
      ]}
    />
  );
}

/** 반지름의 0.7까지 진하고 끝으로 갈수록 옅어지는 원. */
function stainGradient(color: string): string {
  const solid = `${String(patternValues.ink.solidUntil * 100)}%`;
  return `radial-gradient(circle closest-side, ${color} 0%, ${color} ${solid}, ${transparent(color)} 100%)`;
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  stain: { position: 'absolute' },
});
