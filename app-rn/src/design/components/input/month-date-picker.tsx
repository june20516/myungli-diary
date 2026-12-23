import { StyleSheet, View } from 'react-native';

import { space } from '../../tokens/gen/tokens';
import { PrimaryButton } from '../action/primary-button';
import { CalendarMonthView } from '../calendar/calendar-month';
import { SheetScrollView } from '../frame/sheet-scroll-view';

import {
  type CalendarDate,
  type CalendarMonth,
  monthOf,
  partsOfDate,
} from '@/core/clock/calendar-date';
import type { SlotId } from '@/core/ia/ia';
import { formatDate } from '@/core/l10n/date-format';
import { useLanguage, useMessages } from '@/core/l10n/messages-context';

/**
 * 시트 안의 날짜 고르기(`date-picker`의 `calendar`, 일기 목록의 "날짜 골라 쓰기"). 달력에서 길흉과 음력을 뺀
 * 모양이고, 오늘 뒤로는 고르거나 넘길 수 없습니다(D49).
 *
 * 달력만 스크롤하고 아래 버튼은 늘 시트 안에 보입니다(A120).
 */
export function MonthDatePicker({
  month,
  selected,
  today,
  diaryDates,
  onSelect,
  onMonthChange,
  confirm,
}: {
  month: CalendarMonth;
  selected: CalendarDate;
  today: CalendarDate;
  /** 일기를 쓴 날. */
  diaryDates: ReadonlySet<CalendarDate>;
  onSelect: (date: CalendarDate) => void;
  onMonthChange: (month: CalendarMonth) => void;
  /** 아래 버튼. 글자에 고른 날짜가 들어갑니다. `onPress`가 없으면 꺼집니다(그날 일기를 다 채움). */
  confirm: { label: string; onPress: (() => void) | undefined; slotId?: SlotId };
}) {
  const language = useLanguage();
  const { dayCellDiaryWritten, dayCellToday, a11yListSeparator } = useMessages();
  const cellOf = (date: CalendarDate) => {
    const hasDiary = diaryDates.has(date);
    const label = [
      formatDate(language, 'MMMMEEEEd', partsOfDate(date)),
      ...(hasDiary ? [dayCellDiaryWritten] : []),
      ...(date === today ? [dayCellToday] : []),
    ].join(a11yListSeparator);
    return { date, hasDiary, label };
  };
  return (
    <View style={styles.picker}>
      <View style={styles.calendar}>
        <SheetScrollView>
          <CalendarMonthView
            month={month}
            cellOf={cellOf}
            today={today}
            selected={selected}
            onSelect={onSelect}
            onMonthChange={onMonthChange}
            isDateEnabled={(date) => date <= today}
            lastMonth={monthOf(today)}
          />
        </SheetScrollView>
      </View>
      <PrimaryButton label={confirm.label} onPress={confirm.onPress} testID={confirm.slotId} />
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { flexShrink: 1, gap: space.s16 },
  calendar: { flexShrink: 1 },
});
