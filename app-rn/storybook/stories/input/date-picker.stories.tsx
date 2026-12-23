import { useState } from 'react';

import { SheetContent } from '../../sheet-content';
import { Box, noop, story } from '../../story';

import { calendarDate, monthOf, partsOfDate } from '@/core/clock/calendar-date';
import {
  type BirthDate,
  BirthDatePicker,
  type SolarConfirm,
  SolarDatePicker,
} from '@/design/components/input/date-picker';
import { MonthDatePicker } from '@/design/components/input/month-date-picker';

export default { title: '입력/date-picker' };

function Birth({
  initial,
  ...props
}: {
  initial: Omit<BirthDate, 'isLeapMonth'> & { isLeapMonth?: boolean };
  leapMonth?: number;
  solarConfirm?: SolarConfirm;
}) {
  const [value, setValue] = useState<BirthDate>({ isLeapMonth: false, ...initial });
  return (
    <Box>
      <BirthDatePicker value={value} onChange={setValue} {...props} />
    </Box>
  );
}

const today = calendarDate(2026, 10, 13);
const diaryDates = new Set([calendarDate(2026, 10, 2), calendarDate(2026, 10, 12)]);

function DiaryDate() {
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState(today);
  const { month: selectedMonth, day } = partsOfDate(selected);
  return (
    <Box>
      <SheetContent>
        <MonthDatePicker
          month={month}
          selected={selected}
          today={today}
          diaryDates={diaryDates}
          onSelect={setSelected}
          onMonthChange={setMonth}
          confirm={{
            label: `${String(selectedMonth)}월 ${String(day)}일 일기 쓰기`,
            onPress: noop,
          }}
        />
      </SheetContent>
    </Box>
  );
}

function EventDate() {
  const [value, setValue] = useState(calendarDate(2026, 10, 16));
  return (
    <Box>
      <SolarDatePicker value={value} onChange={setValue} />
    </Box>
  );
}

export const Solar = story('birth(양력)', () => (
  <Birth initial={{ calendar: 'solar', year: 1990, month: 3, day: 15 }} />
));
export const LeapMonth = story('birth(음력, 윤2월 칸·확인 줄)', () => (
  <Birth
    initial={{ calendar: 'lunar', year: 2023, month: 2, day: 29, isLeapMonth: true }}
    leapMonth={2}
    solarConfirm={{ text: '양력 2023년 4월 19일' }}
  />
));
export const Confirming = story('birth(음력, 확인 조회 중)', () => (
  <Birth
    initial={{ calendar: 'lunar', year: 1990, month: 4, day: 15 }}
    solarConfirm={{ isLoading: true }}
  />
));
export const Calendar = story('calendar(일기 날짜)', () => <DiaryDate />);
export const Event = story('solar(일정 날짜)', () => <EventDate />);
