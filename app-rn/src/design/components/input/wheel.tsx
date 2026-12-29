import {
  type ComponentRef,
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { PixelRatio, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { hiddenFromReader } from '../../elements/hidden-from-reader';
import { Mask } from '../../elements/text-mask';
import { haptics } from '../../interaction/haptics';
import { AppText } from '../../text/app-text';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { cssGradient } from '../../tokens/css-gradient';
import { radii, space } from '../../tokens/gen/tokens';

/** 휠의 치수(`date-picker`와 `time-picker`의 `wheels`). `rowHeight`는 최소 높이입니다. */
export const wheel = { visibleRows: 5, rowHeight: 40 } as const;

/** 가운데 칸 위의 칸 수. */
const ROWS_ABOVE = (wheel.visibleRows - 1) / 2;
/** 보이는 칸 위아래로 미리 그려 두는 칸 수. 빠르게 튕겨도 빈칸이 보이지 않을 만큼입니다. */
const DRAWN_BESIDE = 14;
/** 마지막 스크롤에서 이만큼 지나면 멈춘 것으로 봅니다. */
const SETTLE_DELAY = 120;
/** 온전한 px가 계산 오차로 한 px 아래로 버려지지 않게 Android에만 더하는 값. 한 px보다 훨씬 작습니다. */
const SNAP_ROUNDING = Platform.OS === 'android' ? 0.01 : 0;

/**
 * 칸의 높이. 글자가 커져 한 줄이 들어가지 않으면 칸도 커집니다.
 *
 * 온전한 px로 올립니다. Android는 `snapToInterval`의 소수 px를 버려, 소수가 남으면 먼 칸일수록 어긋나게 멈춥니다.
 */
export function useWheelRowHeight(): number {
  const { exactHeight } = useLineMetrics({ type: 'subtitle' });
  const height = Math.max(wheel.rowHeight, exactHeight + space.s8 * 2);
  return Math.ceil(height * PixelRatio.get()) / PixelRatio.get();
}

export interface WheelProps {
  /** 칸 수. */
  count: number;
  /** 고른 칸(0부터). */
  index: number;
  labelOf: (index: number) => string;
  /** 다른 칸으로 옮겼을 때. 칸을 하나 넘을 때마다 불립니다. */
  onChange: (index: number) => void;
  /** 무엇을 고르는 휠인지. 스크린리더 이름입니다. */
  label: string;
  isEnabled?: boolean;
  /** `WheelGroup` 안의 너비 비율. */
  flex?: number;
  testID?: string;
}

/**
 * 한 줄로 도는 고르기. 한 칸 넘을 때마다 진동하고 알립니다.
 *
 * 스크린리더에는 값을 올리고 내리는 요소 하나로 보이고, 칸 하나하나는 읽지 않습니다.
 */
export function Wheel({
  count,
  index,
  labelOf,
  onChange,
  label,
  isEnabled = true,
  flex = 1,
  testID,
}: WheelProps) {
  const rowHeight = useWheelRowHeight();
  const selected = clamp(index, count);
  const { scroll, center, step, handlers } = useWheelScroll({
    count,
    selected,
    rowHeight,
    isEnabled,
    onChange,
  });
  const [initialOffset] = useState({ x: 0, y: selected * rowHeight });
  const first = Math.max(0, center - DRAWN_BESIDE);
  const last = Math.min(count - 1, center + DRAWN_BESIDE);
  const actions = [
    ...(selected < count - 1 ? [{ name: 'increment' }] : []),
    ...(selected > 0 ? [{ name: 'decrement' }] : []),
  ];

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: labelOf(selected) }}
      accessibilityState={{ disabled: !isEnabled }}
      accessibilityActions={isEnabled ? actions : []}
      onAccessibilityAction={({ nativeEvent }) => {
        step(nativeEvent.actionName === 'increment' ? 1 : -1);
      }}
      style={{ flex }}
    >
      <ScrollView
        {...hiddenFromReader}
        ref={scroll}
        testID={testID && `${testID}-scroll`}
        scrollEnabled={isEnabled}
        contentOffset={initialOffset}
        snapToInterval={rowHeight + SNAP_ROUNDING}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        {...handlers}
      >
        <View style={{ height: (count + ROWS_ABOVE * 2) * rowHeight }}>
          {Array.from({ length: last - first + 1 }, (_, offset) => first + offset).map((row) => (
            <WheelRow
              key={row}
              label={labelOf(row)}
              top={(row + ROWS_ABOVE) * rowHeight}
              height={rowHeight}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const WheelRow = memo(function WheelRow({
  label,
  top,
  height,
}: {
  label: string;
  top: number;
  height: number;
}) {
  return (
    <View style={[styles.row, { top, height }]}>
      <AppText type="subtitle" numberOfLines={1} ellipsizeMode="clip">
        {label}
      </AppText>
    </View>
  );
});

/** 휠의 스크롤과 고른 칸을 맞춥니다. */
function useWheelScroll({
  count,
  selected,
  rowHeight,
  isEnabled,
  onChange,
}: {
  count: number;
  selected: number;
  rowHeight: number;
  isEnabled: boolean;
  onChange: (index: number) => void;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  /** 가운데에 온 칸. */
  const [center, setCenter] = useState(selected);
  const centerNow = useRef(selected);
  const selectedNow = useRef(selected);
  /** 부모가 알고 있는 칸. 부모가 다시 그리기 전에도 바로 바뀝니다. */
  const reported = useRef(selected);
  const isDragging = useRef(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const moveTo = useCallback(
    (index: number, animated: boolean) => {
      scroll.current?.scrollTo({ y: index * rowHeight, animated });
    },
    [rowHeight],
  );

  /** 도는 동안에는 부모가 무엇을 그리든 끊지 않고, 멈춘 뒤에 부모가 정한 칸으로 맞춥니다. */
  const settle = useCallback(() => {
    settleTimer.current = undefined;
    reported.current = selectedNow.current;
    if (centerNow.current !== selectedNow.current) moveTo(selectedNow.current, false);
  }, [moveTo]);
  const settleLater = () => {
    clearTimeout(settleTimer.current);
    settleTimer.current = isDragging.current ? undefined : setTimeout(settle, SETTLE_DELAY);
  };
  useEffect(
    () => () => {
      clearTimeout(settleTimer.current);
    },
    [],
  );

  useLayoutEffect(() => {
    selectedNow.current = selected;
    const isMoving = isDragging.current || settleTimer.current !== undefined;
    if (!isMoving) settle();
  }, [selected, count, settle]);

  // 칸 높이가 바뀌면(글자 크기 설정) 같은 칸이 가운데에 오게 다시 놓습니다.
  const lastRowHeight = useRef(rowHeight);
  useLayoutEffect(() => {
    if (lastRowHeight.current === rowHeight) return;
    lastRowHeight.current = rowHeight;
    moveTo(selectedNow.current, false);
  }, [rowHeight, moveTo]);

  return {
    scroll,
    center,
    step: (delta: 1 | -1) => {
      moveTo(clamp(selected + delta, count), true);
    },
    handlers: {
      onScroll: ({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }) => {
        const index = clamp(Math.round(nativeEvent.contentOffset.y / rowHeight), count);
        settleLater();
        centerNow.current = index;
        setCenter(index);
        // 도는 중에 잠기면 남은 관성은 알리지 않고, 멈춘 뒤에 되돌립니다.
        if (!isEnabled || index === reported.current) return;
        reported.current = index;
        haptics.selection();
        onChange(index);
      },
      onScrollBeginDrag: () => {
        isDragging.current = true;
        clearTimeout(settleTimer.current);
      },
      onScrollEndDrag: () => {
        isDragging.current = false;
        settleLater();
      },
    },
  };
}

const clamp = (index: number, count: number) => Math.min(Math.max(index, 0), count - 1);

/** 위아래 가장자리로 갈수록 옅어지는 마스크. */
const EDGE_FADE = cssGradient({
  angle: 180,
  stops: [
    { color: '#FFFFFF1F', position: 0 },
    { color: '#FFFFFFFF', position: 0.3 },
    { color: '#FFFFFFFF', position: 0.7 },
    { color: '#FFFFFF1F', position: 1 },
  ],
});

/** `Wheel`들을 한 줄에 놓고 선택 띠와 위아래 흐림을 입힙니다. */
export function WheelGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const rowHeight = useWheelRowHeight();
  return (
    <View testID="wheel-group" style={{ height: rowHeight * wheel.visibleRows }}>
      <View
        testID="wheel-band"
        style={[
          styles.band,
          { top: rowHeight * ROWS_ABOVE, height: rowHeight, backgroundColor: colors.statusBg },
        ]}
      />
      <Mask
        style={styles.fill}
        maskElement={<View style={[styles.fill, { backgroundImage: EDGE_FADE }]} />}
      >
        <View style={styles.wheels}>{children}</View>
      </Mask>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  band: { position: 'absolute', left: 0, right: 0, borderRadius: radii.md },
  fill: { flex: 1 },
  wheels: { flex: 1, flexDirection: 'row' },
});
