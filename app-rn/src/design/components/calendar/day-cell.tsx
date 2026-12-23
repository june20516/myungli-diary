import { type ReactNode, type Ref, useEffect, useRef } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { Seal, sealSizes } from '../../elements/seal';
import { underlineGrowFrame } from '../../interaction/frames';
import { InkPressable, type ViewHandle } from '../../interaction/ink-pressable';
import { linearTiming } from '../../interaction/linear-timing';
import { useMotionPrefs } from '../../interaction/motion-prefs';
import { PatternView } from '../../interaction/pattern-view';
import { motionModeOf, patterns } from '../../interaction/patterns';
import { AppText } from '../../text/app-text';
import { FittedLine } from '../../text/fitted-line';
import { useLineMetrics } from '../../text/line-metrics';
import { useTheme } from '../../theme/theme';
import { type ColorTokens, radii, space } from '../../tokens/gen/tokens';

import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';

/** 날의 길흉 네 단계(V84). 무난한 날은 칸을 채우지 않습니다. */
export type DayLuck = 'great' | 'good' | 'neutral' | 'caution';

/** 길흉 단계의 색. 칸과 범례가 함께 씁니다. */
export const dayLuckColors = (
  colors: ColorTokens,
): Record<Exclude<DayLuck, 'neutral'>, string> => ({
  great: colors.calendarLevelGreat,
  good: colors.calendarLevelGood,
  caution: colors.calendarLevelCaution,
});

/** 날짜 칸의 치수(`day-cell` `parts`). */
export const dayCell = {
  /** 최소 높이. 글자가 커지면 그 글자가 들어가는 만큼만 늘어납니다(V36). */
  height: 62,
  numberBox: { size: 32, top: space.s4 },
  lunarFontSize: 10.5,
  dotSize: 5,
  /** 음력과 일정 점 사이, 일정 점 아래. */
  dotGap: 2,
  underline: { width: 14, height: 2, gap: space.s2 },
  outsideMonthOpacity: 0.35,
  /** 칸 안 글자의 배율 상한. */
  textScale: { max: 1.3 },
} as const;

/** 숫자 상자 가운데의 높이. 도장과 숫자가 여기에 겹칩니다. */
const NUMBER_CENTER = dayCell.numberBox.top + dayCell.numberBox.size / 2;
const LUNAR_TOP = dayCell.numberBox.top + dayCell.numberBox.size;

/** 도장의 위끝. 불러오는 중의 도장 자리도 같습니다. */
export const DAY_SEAL_TOP = NUMBER_CENTER - sealSizes.cell / 2;

/** 날짜 칸 하나에 그릴 값. */
export interface DayCellData {
  readonly date: CalendarDate;
  /** 스크린리더가 읽는 글. 길흉도 낱말로 넣습니다. */
  readonly label: string;
  /** 없으면(아직 받지 못한 달) 채우지 않습니다. */
  readonly luck?: DayLuck | undefined;
  /** 음력이나 절기 글자. 초하루는 'M.1', 절기 날은 절기 이름, 그 밖에는 일만입니다. */
  readonly lunar?: string | undefined;
  readonly isSolarTerm?: boolean;
  readonly hasDiary?: boolean;
  readonly hasEvent?: boolean;
}

export interface DayCellProps {
  data: DayCellData;
  isToday?: boolean;
  isSelected?: boolean;
  /** 보이는 달의 바깥 날짜인지. 숫자가 흐리고 길흉을 채우지 않습니다. */
  isOutsideMonth?: boolean;
  /** 없으면 누를 수 없는 날입니다. */
  onPress?: (() => void) | undefined;
  ref?: Ref<ViewHandle>;
}

/**
 * 날짜 칸(`day-cell`). 길흉 바탕, 일기 도장, 오늘 윤곽, 숫자, 선택 밑줄, 일정 점을 이 순서로 겹칩니다. 도장이
 * 바탕과 섞여 보이는 것은 의도입니다.
 */
export function DayCell({
  data: { date, label, luck, lunar, isSolarTerm = false, hasDiary = false, hasEvent = false },
  isToday = false,
  isSelected = false,
  isOutsideMonth = false,
  onPress,
  ref,
}: DayCellProps) {
  const { colors } = useTheme();
  const number = useLineMetrics({ type: 'numericCalendar' }, dayCell.textScale);
  const lunarLine = useLineMetrics(
    { type: 'captionSm', size: dayCell.lunarFontSize },
    dayCell.textScale,
  );
  // 음력이 없는 칸도 자리를 비워 두어 일정 점의 높이가 같습니다.
  const dotTop = LUNAR_TOP + lunarLine.exactHeight + dayCell.dotGap;
  const height = Math.max(dayCell.height, dotTop + dayCell.dotSize + dayCell.dotGap);
  const isDisabled = onPress === undefined;
  const isFilled = luck !== undefined && luck !== 'neutral' && !isOutsideMonth;

  const lunarText = (
    <AppText
      type="captionSm"
      size={dayCell.lunarFontSize}
      scalesWithText={dayCell.textScale}
      color={colors.textSecondary}
      {...(isSolarTerm && { weight: '700' })}
      numberOfLines={1}
      ellipsizeMode="clip"
    >
      {lunar}
    </AppText>
  );

  return (
    <InkPressable
      {...(ref && { ref })}
      role="cell"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      borderRadius={radii.sm}
      style={{ height }}
    >
      {isFilled && (
        <View
          testID="day-luck"
          style={[styles.luck, { backgroundColor: dayLuckColors(colors)[luck] }]}
        />
      )}
      {hasDiary && (
        <Layer top={DAY_SEAL_TOP}>
          <Seal size="cell" variant="soft" />
        </Layer>
      )}
      {isToday && (
        <Layer top={DAY_SEAL_TOP}>
          <Seal size="cell" variant="outline" />
        </Layer>
      )}
      <Layer
        top={dayCell.numberBox.top}
        height={dayCell.numberBox.size}
        style={isOutsideMonth && styles.outsideMonth}
        testID="day-number"
      >
        <AppText
          type="numericCalendar"
          scalesWithText={dayCell.textScale}
          color={numberColor(colors, { isDisabled, isSelected, hasDiary })}
          {...(isSelected && !isDisabled && { weight: '700' })}
          numberOfLines={1}
          ellipsizeMode="clip"
        >
          {partsOfDate(date).day}
        </AppText>
      </Layer>
      {lunar !== undefined && (
        <Layer top={LUNAR_TOP} height={lunarLine.exactHeight}>
          {isSolarTerm ? <FittedLine>{lunarText}</FittedLine> : lunarText}
        </Layer>
      )}
      <Layer top={NUMBER_CENTER + number.height / 2 + dayCell.underline.gap}>
        <SelectedUnderline isSelected={isSelected} />
      </Layer>
      {hasEvent && (
        <Layer top={dotTop}>
          <View
            testID="day-event-dot"
            style={[styles.dot, { backgroundColor: colors.actionPrimary }]}
          />
        </Layer>
      )}
    </InkPressable>
  );
}

/** 칸 가로 가운데에 겹치는 층. */
const Layer = ({
  top,
  height,
  style,
  testID,
  children,
}: {
  top: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
}) => (
  <View testID={testID} style={[styles.layer, { top, height }, style]}>
    {children}
  </View>
);

/** 고르면 가운데에서 자라는 밑줄(`mark.underline-grow`). 처음부터 고른 칸은 다 자란 채로 시작합니다. */
function SelectedUnderline({ isSelected }: { isSelected: boolean }) {
  const { colors } = useTheme();
  const mode = motionModeOf(patterns.markUnderlineGrow, useMotionPrefs());
  const progress = useSharedValue(isSelected ? 1 : 0);
  const wasSelected = useRef(isSelected);
  useEffect(() => {
    if (wasSelected.current === isSelected) return;
    wasSelected.current = isSelected;
    progress.value = isSelected
      ? withTiming(1, linearTiming(patterns.markUnderlineGrow.duration))
      : 0;
  }, [isSelected, progress]);
  const frame = useDerivedValue(() => underlineGrowFrame(progress.value, mode));
  if (!isSelected) return null;
  return (
    <PatternView
      testID="day-underline"
      frame={frame}
      style={[styles.underline, { backgroundColor: colors.actionPrimary }]}
    />
  );
}

function numberColor(
  colors: ColorTokens,
  { isDisabled, isSelected, hasDiary }: Record<'isDisabled' | 'isSelected' | 'hasDiary', boolean>,
): string {
  if (isDisabled) return colors.disabledFg;
  if (!isSelected) return colors.textPrimary;
  // 옅은 도장 위에서는 대비를 위해 한 단계 진하게 씁니다(V24).
  return hasDiary ? colors.sealOnSoft : colors.actionPrimary;
}

const styles = StyleSheet.create({
  luck: { ...StyleSheet.absoluteFill, borderRadius: radii.sm },
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outsideMonth: { opacity: dayCell.outsideMonthOpacity },
  underline: {
    width: dayCell.underline.width,
    height: dayCell.underline.height,
    borderRadius: radii.full,
  },
  dot: { width: dayCell.dotSize, height: dayCell.dotSize, borderRadius: radii.full },
});
