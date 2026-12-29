import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppIcon } from '../../elements/app-icon';
import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { MIN_TARGET } from '../../interaction/hit-slop';
import { InkPressable } from '../../interaction/ink-pressable';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { patterns } from '../../interaction/patterns';
import { useTheme } from '../../theme/theme';
import { transparent } from '../../theme/transparent';
import { iconSizes, space } from '../../tokens/gen/tokens';

/** 가로 스크롤 알림의 치수(`scroll-hint` `parts`). */
export const scrollHint = { fadeWidth: 24, arrowsGap: space.s4 } as const;

/** 끝에 닿았다고 볼 오차. */
const TOLERANCE = 0.5;

/**
 * 가로로 미는 한 줄(`scroll-hint`, V90). 더 있는 쪽 끝만 카드 바탕으로 흐리고, 줄 아래에 보이는 폭만큼 넘기는 겹
 * 화살표를 둡니다. 줄 자체를 읽으므로 화살표는 읽지 않습니다.
 */
export function ScrollHint({
  showsArrows = true,
  initialOffset = 0,
  testID,
  children,
}: {
  /** 끄면 흐림만 둡니다(일기 줄의 태그, V103). */
  showsArrows?: boolean;
  /** 처음에 넘겨 둘 거리. */
  initialOffset?: number;
  testID?: string;
  children: ReactNode;
}) {
  const { reduceMotion } = useMotionPrefs();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const line = useRef({ offset: initialOffset, viewport: 0, content: 0 });
  // 다시 그려도 넘긴 자리가 되돌아가지 않게 처음 값을 지킵니다.
  const [start] = useState({ x: initialOffset, y: 0 });
  const [more, setMore] = useState({ before: false, after: false });

  const update = (change: Partial<typeof line.current>) => {
    const { offset, viewport, content } = Object.assign(line.current, change);
    const before = offset > TOLERANCE;
    const after = offset < content - viewport - TOLERANCE;
    setMore((last) => (last.before === before && last.after === after ? last : { before, after }));
  };
  const turnPage = (direction: 1 | -1) => {
    const { offset, viewport, content } = line.current;
    const target = Math.min(Math.max(0, offset + direction * viewport), content - viewport);
    scroller.current?.scrollTo({ x: target, animated: !reduceMotion });
  };

  return (
    <View>
      <View>
        <ScrollView
          ref={scroller}
          testID={testID}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentOffset={start}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            update({ offset: nativeEvent.contentOffset.x });
          }}
          onLayout={({ nativeEvent }) => {
            update({ viewport: nativeEvent.layout.width });
          }}
          onContentSizeChange={(content) => {
            update({ content });
          }}
          style={styles.line}
        >
          {children}
        </ScrollView>
        <EdgeFade side="start" isVisible={more.before} />
        <EdgeFade side="end" isVisible={more.after} />
      </View>
      {showsArrows && (more.before || more.after) && (
        <View {...hiddenFromReader} style={styles.arrows}>
          <Arrow
            name="caretDoubleLeft"
            isVisible={more.before}
            onPress={() => {
              turnPage(-1);
            }}
          />
          <Arrow
            name="caretDoubleRight"
            isVisible={more.after}
            onPress={() => {
              turnPage(1);
            }}
          />
        </View>
      )}
    </View>
  );
}

function EdgeFade({ side, isVisible }: { side: 'start' | 'end'; isVisible: boolean }) {
  const { bgSheet } = useTheme().colors;
  const direction = side === 'start' ? 'to right' : 'to left';
  return (
    <Fading
      isVisible={isVisible}
      isTouchable={false}
      testID={`scroll-fade-${side}`}
      style={[
        styles.fade,
        side === 'start' ? styles.start : styles.end,
        {
          backgroundImage: `linear-gradient(${direction}, ${bgSheet}, ${transparent(bgSheet)})`,
        },
      ]}
    />
  );
}

/** 보이지 않을 때도 자리를 지켜, 반대쪽 화살표가 제 끝에 남고 줄 높이가 그대로입니다. */
function Arrow({
  name,
  isVisible,
  onPress,
}: {
  name: 'caretDoubleLeft' | 'caretDoubleRight';
  isVisible: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Fading isVisible={isVisible} isTouchable={isVisible} testID={`scroll-${name}`}>
      <InkPressable
        onPress={onPress}
        inkColor={colors.textSecondary}
        borderRadius={MIN_TARGET / 2}
        style={styles.arrow}
      >
        <AppIcon name={name} size={iconSizes.s16} color={colors.textSecondary} />
      </InkPressable>
    </Fading>
  );
}

/** 투명도만 바꿔 보이고 숨깁니다. 동작 줄이기에서는 바로 바뀝니다. */
function Fading({
  isVisible,
  isTouchable,
  testID,
  style,
  children,
}: {
  isVisible: boolean;
  isTouchable: boolean;
  testID: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { reduceMotion } = useMotionPrefs();
  const opacity = useSharedValue(isVisible ? 1 : 0);
  useEffect(() => {
    const duration = reduceMotion ? 0 : patterns.appearSeep.duration;
    opacity.value = withTiming(isVisible ? 1 : 0, linearTiming(duration));
  }, [isVisible, reduceMotion, opacity]);
  const shown = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      testID={testID}
      pointerEvents={isTouchable ? 'auto' : 'none'}
      style={[style, shown]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  line: { flexGrow: 0 },
  fade: { position: 'absolute', top: 0, bottom: 0, width: scrollHint.fadeWidth },
  start: { start: 0 },
  end: { end: 0 },
  arrows: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: scrollHint.arrowsGap,
  },
  arrow: {
    width: MIN_TARGET,
    height: MIN_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
