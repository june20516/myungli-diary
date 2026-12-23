import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  makeMutable,
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import {
  scrimOpacity,
  sheetEnterFrame,
  sheetExitFrame,
  sheetStackFrame,
} from '../../interaction/frames';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { type MotionMode, motionModeOf, patterns, patternValues } from '../../interaction/patterns';
import { SurfaceActiveContext, useSurfaceActive } from '../../interaction/surface-active';
import { useTheme } from '../../theme/theme';
import { motion, radii, space } from '../../tokens/gen/tokens';

import { OpeningFocusContext, useOpeningFocus } from './sheet-heading';
import { type SheetScroll, SheetScrollContext } from './sheet-scroll-view';

import { useMessages } from '@/core/l10n/messages-context';

/** `half`는 짧은 내용(화면 60%까지), `full`은 긴 내용(위 안전 영역 + 12까지). 내용이 짧으면 내용만큼입니다. */
export type SheetSize = 'half' | 'full';

/** 시트의 치수(`sheet` `parts`). */
export const sheetFrame = {
  halfFraction: 0.6,
  fullTopGap: 12,
  handleArea: { height: 24, touchHeight: 44 },
  handle: { width: 36, height: 4 },
  paddingX: space.s24,
  paddingBottom: space.s24,
  /** 놓을 때 닫는 기준: 시트 높이의 비율이나 아래 방향 속도(dp/s, A120). */
  dismiss: { fraction: 0.25, velocity: 700 },
} as const;

/** 끌기로 치는 이동 거리. 가로로 먼저 움직이면 안쪽의 가로 스크롤에 넘깁니다. */
const DRAG_SLOP = 10;

/** 시트 하나의 움직임. 바로 아래 시트가 읽고 함께 움직입니다. */
export interface SheetLayer {
  readonly height: SharedValue<number>;
  /** 나타난 정도(0~1). 곡선을 입히기 전 값입니다. */
  readonly shown: SharedValue<number>;
  /** 손가락을 따라 내려간 거리. */
  readonly drag: SharedValue<number>;
}

export const createSheetLayer = (): SheetLayer => ({
  height: makeMutable(0),
  shown: makeMutable(0),
  drag: makeMutable(0),
});

export function shouldDismissSheet({
  distance,
  velocity,
  height,
}: {
  distance: number;
  velocity: number;
  height: number;
}): boolean {
  'worklet';
  const { fraction, velocity: limit } = sheetFrame.dismiss;
  return distance >= height * fraction || velocity > limit;
}

/** 아래 시트의 머리가 위 시트 위로 14 보이게 올라갈 거리. 이미 더 크면 0입니다. */
export function sheetStackLift({ below, above }: { below: number; above: number }): number {
  'worklet';
  return Math.max(0, above + patternValues.stack.peekHeight - below);
}

/** 시트의 최대 높이. 쌓인 시트는 아래 시트의 머리가 보일 자리를 남깁니다. */
function useMaxHeight(size: SheetSize, isStacked: boolean): number {
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const full = height - top - sheetFrame.fullTopGap;
  const own = size === 'half' ? height * sheetFrame.halfFraction : full;
  return isStacked ? Math.min(own, full - patternValues.stack.peekHeight) : own;
}

/** 시트 하나(`sheet`). 여는 일은 `SheetHost`가 합니다. */
export function Sheet({
  size,
  label,
  screenId,
  present,
  layer,
  above,
  isStacked,
  close,
  onGone,
  children,
}: {
  size: SheetSize;
  label: string;
  screenId?: string | undefined;
  /** false가 되면 내려가고, 다 내려가면 `onGone`을 부릅니다. */
  present: boolean;
  layer: SheetLayer;
  /** 이 시트 위에 쌓인 시트. 하나가 닫히는 중에 다음 것을 열면 잠시 둘입니다. */
  above: readonly SheetLayer[];
  /** 다른 시트 위에 쌓였는지. 쌓인 시트는 덮개를 그리지 않습니다. */
  isStacked: boolean;
  close: () => void;
  onGone: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { sheetDismiss } = useMessages();
  const { bottom } = useSafeAreaInsets();
  const maxHeight = useMaxHeight(size, isStacked);
  const mode = motionModeOf(patterns.sheetEnter, useMotionPrefs());
  const { height, shown, drag } = layer;
  const { gesture, scroll } = useSheetDrag(layer, { isEnabled: present, close });

  const isUncovered = useSurfaceActive();
  const [hasArrived, setHasArrived] = useState(false);
  const hasEntered = useRef(false);
  const enter = () => {
    if (hasEntered.current) return;
    hasEntered.current = true;
    shown.set(
      withTiming(1, linearTiming(patterns.sheetEnter.duration), (finished) => {
        if (finished) scheduleOnRN(setHasArrived, true);
      }),
    );
  };
  useEffect(() => {
    if (present) return;
    const duration = patterns.sheetExit.duration * shown.value;
    shown.set(
      withTiming(0, linearTiming(duration), (finished) => {
        if (finished) scheduleOnRN(onGone);
      }),
    );
    // `onGone`은 그릴 때마다 새로 오지만 하는 일이 같습니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present, shown]);

  const moved = useAnimatedStyle(() => {
    const frame = present
      ? sheetEnterFrame(shown.value, mode)
      : sheetExitFrame(1 - shown.value, mode);
    return {
      // 높이를 알기 전에는 아래에 놓을 수 없으므로 그리지 않습니다.
      opacity: height.value === 0 ? 0 : frame.opacity,
      transform: [
        {
          translateY:
            frame.shiftY * height.value +
            drag.value * shown.value +
            stackFrameOf(above, height.value, mode).translateY,
        },
      ],
    };
  });
  const scrim = useAnimatedStyle(() => ({
    opacity: present ? scrimOpacity(shown.value, 'enter') : scrimOpacity(1 - shown.value, 'exit'),
  }));
  const veil = useAnimatedStyle(() => ({
    opacity: stackFrameOf(above, height.value, mode).veilOpacity,
  }));

  const heading = useOpeningFocus(label);
  const isFront = present && above.length === 0;
  return (
    <View
      collapsable={false}
      accessibilityViewIsModal={isFront}
      onAccessibilityEscape={close}
      pointerEvents={present ? 'auto' : 'none'}
      {...(!isFront && hiddenFromReader)}
      style={StyleSheet.absoluteFill}
    >
      {!isStacked && (
        <Animated.View
          testID="sheet-scrim"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}
        />
      )}
      <Pressable
        testID="sheet-outside"
        accessibilityRole="button"
        accessibilityLabel={sheetDismiss}
        onPress={close}
        style={StyleSheet.absoluteFill}
      />
      <GestureDetector gesture={gesture}>
        <Animated.View
          testID="sheet"
          onLayout={({ nativeEvent }) => {
            height.set(nativeEvent.layout.height);
            enter();
          }}
          style={[styles.frame, { maxHeight, backgroundColor: colors.bgSheet }, moved]}
        >
          <View
            testID={screenId}
            role="dialog"
            accessibilityLabel={label}
            style={[styles.content, { paddingBottom: sheetFrame.paddingBottom + bottom }]}
          >
            <View style={styles.handleArea}>
              <View
                testID="sheet-handle"
                style={[styles.handle, { backgroundColor: colors.line }]}
              />
            </View>
            <OpeningFocusContext value={heading}>
              <SheetScrollContext value={scroll}>
                <SurfaceActiveContext value={isUncovered && hasArrived && present}>
                  {children}
                </SurfaceActiveContext>
              </SheetScrollContext>
            </OpeningFocusContext>
          </View>
          <Animated.View
            testID="sheet-veil"
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.veil, veil]}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** 위에 쌓인 시트가 덮는 정도에 따른 이 시트의 자리와 어두움. 둘이면 더 덮은 쪽을 따릅니다. */
function stackFrameOf(above: readonly SheetLayer[], height: number, mode: MotionMode) {
  'worklet';
  let translateY = 0;
  let veilOpacity = 0;
  for (const sheet of above) {
    const aboveHeight = sheet.height.value;
    if (aboveHeight === 0) continue;
    const frame = sheetStackFrame(sheet.shown.value, mode, {
      lift: sheetStackLift({ below: height, above: aboveHeight }),
      drag: sheet.drag.value / aboveHeight,
    });
    translateY = Math.min(translateY, frame.translateY);
    veilOpacity = Math.max(veilOpacity, frame.veilOpacity);
  }
  return { translateY, veilOpacity };
}

const settle = {
  duration: motion.short,
  easing: Easing.bezierFn(0, 0, 0.58, 1),
  reduceMotion: ReduceMotion.Never,
};

/**
 * 끌어 내려 닫기. 핸들 자리에서는 언제나, 내용에서는 맨 위까지 스크롤된 때만 시트가 손가락을 따라 내려갑니다.
 */
function useSheetDrag(
  { height, drag }: SheetLayer,
  { isEnabled, close }: { isEnabled: boolean; close: () => void },
) {
  const offset = useSharedValue(0);
  const isLocked = useSharedValue(false);
  const startsAtHandle = useSharedValue(false);
  const lastY = useSharedValue(0);
  const gesture = usePanGesture({
    testID: 'sheet-drag',
    enabled: isEnabled,
    activeOffsetY: [-DRAG_SLOP, DRAG_SLOP],
    failOffsetX: [-DRAG_SLOP, DRAG_SLOP],
    onBegin: ({ y }) => {
      'worklet';
      startsAtHandle.value = y < sheetFrame.handleArea.touchHeight;
    },
    onActivate: ({ translationY }) => {
      'worklet';
      lastY.value = translationY;
      isLocked.value = startsAtHandle.value;
    },
    onUpdate: ({ translationY }) => {
      'worklet';
      const moved = translationY - lastY.value;
      lastY.value = translationY;
      const movesSheet = startsAtHandle.value || drag.value > 0;
      // 스크롤이 남아 있으면 그만큼은 내용이 움직이고, 맨 위를 넘은 몫만 시트가 움직입니다.
      const pulled = movesSheet ? moved : moved - offset.value;
      drag.set(Math.max(0, drag.value + pulled));
      // 한 번에 맨 위를 넘었으면, 뒤따르는 스크롤이 중간이 아니라 맨 위에 멈추게 합니다.
      if (!movesSheet && pulled > 0) offset.value = 0;
      isLocked.value = startsAtHandle.value || drag.value > 0;
    },
    onDeactivate: ({ velocityY, canceled }) => {
      'worklet';
      const distance = drag.value;
      const isDismissed =
        !canceled &&
        distance > 0 &&
        shouldDismissSheet({ distance, velocity: velocityY, height: height.value });
      if (isDismissed) {
        scheduleOnRN(close);
        return;
      }
      drag.set(
        withTiming(0, settle, () => {
          isLocked.value = false;
        }),
      );
    },
  });
  const scroll = useMemo<SheetScroll>(
    () => ({ dragGesture: gesture, offset, isLocked }),
    [gesture, offset, isLocked],
  );
  return { gesture, scroll };
}

const { handleArea, handle } = sheetFrame;

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
  },
  content: { flexShrink: 1, paddingHorizontal: sheetFrame.paddingX },
  handleArea: { height: handleArea.height, alignItems: 'center', justifyContent: 'center' },
  handle: { ...handle, borderRadius: radii.full },
  veil: {
    backgroundColor: 'black',
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
  },
});
