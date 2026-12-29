import { type ReactNode, useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { AppIcon } from '../../elements/app-icon';
import { ReaderGroupName } from '../../elements/reader-group';
import { SealBone } from '../../elements/seal';
import { SkeletonBone } from '../../elements/skeleton-bone';
import { InkPressable, type ViewHandle } from '../../interaction/ink-pressable';
import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { radii } from '../../tokens/gen/tokens';
import { SeepOnChange } from '../feedback/seep-presence';
import { useSkeletonVisible } from '../feedback/skeleton';

import { DAY_SEAL_TOP, DayCell, type DayCellData, dayCell } from './day-cell';

import {
  addMonths,
  type CalendarDate,
  type CalendarMonth,
  firstDayOf,
  isSupportedDate,
  isSupportedMonth,
  monthGridDays,
  monthOf,
  partsOfDate,
} from '@/core/clock/calendar-date';
import { formatDate, SHORT_WEEKDAYS } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';

/** 달 격자의 치수(`calendar-month` `parts`). */
export const calendarMonth = {
  headerTarget: 44,
  weekdaysHeight: 28,
  columns: 7,
  gap: 2,
} as const;

/** 달을 넘기는 밀기: 손가락이 움직였다고 보는 거리, 느리게 밀 때의 거리, 빠르게 밀 때의 속도(초당). */
export const monthSwipe = { slop: 18, distance: 48, velocity: 300 } as const;

export interface CalendarMonthViewProps {
  month: CalendarMonth;
  /** 날짜마다의 칸 값. 지원 범위 밖 날짜에도 불립니다. */
  cellOf: (date: CalendarDate) => DayCellData;
  today: CalendarDate;
  selected?: CalendarDate | undefined;
  /** 길흉을 받는 중. 숫자는 바로 보이고 길흉 바탕과 도장 자리만 skeleton입니다. */
  isLoading?: boolean;
  onSelect: (date: CalendarDate) => void;
  /** 이전, 다음, 밀기로 달을 넘길 때. 넘길 수 있는 달만 줍니다. */
  onMonthChange: (month: CalendarMonth) => void;
  /** 누를 수 있는 날짜인지. 없으면 지원하는 모든 날짜입니다. */
  isDateEnabled?: (date: CalendarDate) => boolean;
  /** 이 달 뒤로는 넘기지 않습니다. */
  lastMonth?: CalendarMonth | undefined;
  skeletonDelay?: number;
  /** 바뀔 때마다 스크린리더 초점을 오늘 칸으로 옮깁니다. 달력 탭을 다시 누르면 늘립니다(V127). */
  todayFocusRequest?: number;
}

/**
 * 한 달 격자(`calendar-month`): 달 이름과 이전, 다음, 요일 머리, 일요일에 시작하는 6주. 달을 넘기면 격자만
 * 스미고 머리는 그대로입니다. 격자 아래 범례는 `CalendarLegend`입니다.
 */
export function CalendarMonthView({
  month,
  cellOf,
  today,
  selected,
  isLoading = false,
  onSelect,
  onMonthChange,
  isDateEnabled = () => true,
  lastMonth,
  skeletonDelay,
  todayFocusRequest = 0,
}: CalendarMonthViewProps) {
  const { colors } = useTheme();
  const { calendarPrevMonth, calendarNextMonth, skeletonLabel } = useMessages();
  const title = formatDate(useLanguage(), 'yMMMM', partsOfDate(firstDayOf(month)));
  const isSkeletonVisible = useSkeletonVisible(isLoading, skeletonDelay);
  const todayCell = useRef<ViewHandle>(null);
  useAnnounceChange(title);
  useFocusOnRequest(todayCell, todayFocusRequest);

  const goTo = (target: CalendarMonth) =>
    isSupportedMonth(target) && (lastMonth === undefined || target <= lastMonth)
      ? () => {
          onMonthChange(target);
        }
      : undefined;
  const goPrevious = goTo(addMonths(month, -1));
  const goNext = goTo(addMonths(month, 1));
  const swipe = useMonthSwipe({ goPrevious, goNext });

  const cellFor = (date: CalendarDate) => {
    const isOutsideMonth = monthOf(date) !== month;
    const isToday = date === today;
    const canPress = isSupportedDate(date) && isDateEnabled(date);
    return (
      <View key={date} testID={`day-${date}`} style={styles.column}>
        {isSkeletonVisible && !isOutsideMonth && <DayCellBones />}
        <DayCell
          {...(isToday && { ref: todayCell })}
          data={cellOf(date)}
          isToday={isToday}
          isSelected={date === selected}
          isOutsideMonth={isOutsideMonth}
          onPress={
            canPress
              ? () => {
                  onSelect(date);
                }
              : undefined
          }
        />
      </View>
    );
  };

  return (
    <View>
      <View style={styles.header}>
        <AppText type="subtitle" color={colors.textPrimary} style={styles.title}>
          {title}
        </AppText>
        <MonthStep icon="caretLeft" label={calendarPrevMonth} onPress={goPrevious} />
        <MonthStep icon="caretRight" label={calendarNextMonth} onPress={goNext} />
      </View>
      <View>
        {isSkeletonVisible && <ReaderGroupName label={skeletonLabel} role="progressbar" />}
        <GestureDetector gesture={swipe}>
          <View>
            <Weekdays />
            <SeepOnChange changeKey={month} testID="month-grid">
              <View style={styles.weeks}>
                {weeksOf(month).map((week) => (
                  <Week key={week[0]}>{week.map(cellFor)}</Week>
                ))}
              </View>
            </SeepOnChange>
          </View>
        </GestureDetector>
      </View>
    </View>
  );
}

/** 요일 머리. 요일 색은 여기에만 쓰고 날짜 숫자에는 쓰지 않습니다. */
function Weekdays() {
  const { colors } = useTheme();
  const names = SHORT_WEEKDAYS[useLanguage()];
  const colorOf = (weekday: number) => {
    if (weekday === 0) return colors.calendarWeekdaySun;
    if (weekday === 6) return colors.calendarWeekdaySat;
    return colors.textSecondary;
  };
  return (
    <View testID="month-weekdays" style={styles.weekdays}>
      {names.map((name, weekday) => (
        <View key={name} style={[styles.column, styles.weekday]}>
          <AppText
            type="captionMd"
            scalesWithText={dayCell.textScale}
            color={colorOf(weekday)}
            numberOfLines={1}
            ellipsizeMode="clip"
          >
            {name}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const Week = ({ children }: { children: ReactNode }) => <View style={styles.week}>{children}</View>;

/** 이전 달과 다음 달 단추. 넘길 수 없으면 흐립니다. */
function MonthStep({
  icon,
  label,
  onPress,
}: {
  icon: 'caretLeft' | 'caretRight';
  label: string;
  onPress: (() => void) | undefined;
}) {
  const { colors } = useTheme();
  return (
    <InkPressable
      accessibilityLabel={label}
      disabled={onPress === undefined}
      onPress={onPress}
      borderRadius={calendarMonth.headerTarget / 2}
      style={styles.step}
    >
      <AppIcon name={icon} color={onPress ? colors.textPrimary : colors.disabledFg} />
    </InkPressable>
  );
}

/** 칸 아래에 까는 길흉 바탕과 도장 자리. */
const DayCellBones = () => (
  <View testID="day-bones" style={StyleSheet.absoluteFill}>
    <SkeletonBone height="100%" borderRadius={radii.sm} />
    <View style={styles.sealBone}>
      <SealBone size="cell" index={1} />
    </View>
  </View>
);

/** 빠르게 던졌으면 던진 쪽을, 아니면 끈 쪽을 따릅니다. 왼쪽으로 밀면 다음 달입니다. */
function useMonthSwipe({
  goPrevious,
  goNext,
}: Record<'goPrevious' | 'goNext', (() => void) | undefined>) {
  const start = useRef(0);
  return usePanGesture({
    testID: 'month-swipe',
    runOnJS: true,
    activeOffsetX: [-monthSwipe.slop, monthSwipe.slop],
    failOffsetY: [-monthSwipe.slop, monthSwipe.slop],
    onActivate: ({ translationX }) => {
      start.current = translationX;
    },
    onDeactivate: ({ canceled, translationX, velocityX }) => {
      if (canceled) return;
      const direction = swipeDirection(translationX - start.current, velocityX);
      if (direction < 0) goNext?.();
      if (direction > 0) goPrevious?.();
    },
  });
}

/** 민 쪽(-1 왼쪽, 1 오른쪽). 짧고 느리면 0입니다. */
export function swipeDirection(distance: number, velocity: number): number {
  if (Math.abs(velocity) > monthSwipe.velocity) return Math.sign(velocity);
  if (Math.abs(distance) > monthSwipe.distance) return Math.sign(distance);
  return 0;
}

/** 글이 바뀌면 스크린리더에 알립니다. 처음에는 알리지 않습니다. */
function useAnnounceChange(text: string) {
  const last = useRef(text);
  useEffect(() => {
    if (last.current === text) return;
    last.current = text;
    AccessibilityInfo.announceForAccessibility(text);
  }, [text]);
}

/** `request`가 바뀌면 스크린리더 초점을 옮깁니다. */
function useFocusOnRequest(target: { readonly current: ViewHandle | null }, request: number) {
  const last = useRef(request);
  useEffect(() => {
    if (last.current === request) return;
    last.current = request;
    if (target.current) AccessibilityInfo.sendAccessibilityEvent(target.current, 'focus');
  }, [target, request]);
}

function weeksOf(month: CalendarMonth): CalendarDate[][] {
  const days = monthGridDays(month);
  const { columns } = calendarMonth;
  return Array.from({ length: days.length / columns }, (_, week) =>
    days.slice(week * columns, (week + 1) * columns),
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  step: {
    width: calendarMonth.headerTarget,
    height: calendarMonth.headerTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdays: {
    flexDirection: 'row',
    gap: calendarMonth.gap,
    minHeight: calendarMonth.weekdaysHeight,
  },
  weekday: { alignItems: 'center', justifyContent: 'center' },
  weeks: { gap: calendarMonth.gap },
  week: { flexDirection: 'row', gap: calendarMonth.gap },
  column: { flex: 1 },
  sealBone: { position: 'absolute', top: DAY_SEAL_TOP, left: 0, right: 0, alignItems: 'center' },
});
