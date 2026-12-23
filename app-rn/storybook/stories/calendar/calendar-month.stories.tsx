import { useState } from 'react';

import { Box, noop, story } from '../../story';

import {
  type CalendarDate,
  calendarDate,
  FIRST_SUPPORTED_MONTH,
  monthOf,
  partsOfDate,
} from '@/core/clock/calendar-date';
import { CalendarLegend } from '@/design/components/calendar/calendar-legend';
import { CalendarMonthView } from '@/design/components/calendar/calendar-month';
import type { DayCellData, DayLuck } from '@/design/components/calendar/day-cell';

export default { title: '달력/calendar-month' };

const today = calendarDate(2026, 10, 16);
const diaryDays = new Set([2, 6, 11, 14, 21]);
const eventDays = new Set([6, 11, 16, 21, 29]);
const lunarNames = new Map([
  [8, '한로'],
  [10, '9.1'],
]);

function luckOf(day: number): DayLuck {
  if (day % 11 === 5) return 'great';
  if (day % 5 === 1) return 'good';
  return day % 7 === 3 ? 'caution' : 'neutral';
}

/** 길흉, 초하루, 절기, 일기 도장, 일정 점을 고루 섞은 칸. */
function sampleCell(date: CalendarDate, isLoading: boolean): DayCellData {
  const { month, day } = partsOfDate(date);
  return {
    date,
    label: `${String(month)}월 ${String(day)}일`,
    luck: isLoading ? undefined : luckOf(day),
    lunar: lunarNames.get(day) ?? String(((day + 20) % 30) + 1),
    isSolarTerm: day === 8,
    hasDiary: diaryDays.has(day),
    hasEvent: eventDays.has(day),
  };
}

function Month({ initial = monthOf(today), isLoading = false }) {
  const [month, setMonth] = useState(initial);
  const [selected, setSelected] = useState(calendarDate(2026, 10, 21));
  return (
    <Box width={340}>
      <CalendarMonthView
        month={month}
        cellOf={(date) => sampleCell(date, isLoading)}
        isLoading={isLoading}
        today={today}
        selected={selected}
        onSelect={setSelected}
        onMonthChange={setMonth}
      />
      <CalendarLegend onRulePress={noop} />
    </Box>
  );
}

export const Basic = story('기본(밀기·이전·다음)', () => <Month />);
export const Loading = story('loading', () => <Month isLoading />);
export const FirstMonth = story('범위 끝(1900-02)', () => (
  <Month initial={FIRST_SUPPORTED_MONTH} />
));
