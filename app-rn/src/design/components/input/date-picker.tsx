import { StyleSheet, View } from 'react-native';

import { AppText } from '../../text/app-text';
import { useTheme } from '../../theme/theme';
import { space } from '../../tokens/gen/tokens';
import { SeepPresence } from '../feedback/seep-presence';
import { SkeletonBlock, SkeletonTextLines } from '../feedback/skeleton';

import { Segmented } from './segmented';
import { Wheel, WheelGroup } from './wheel';

import {
  type CalendarDate,
  type CalendarMonth,
  calendarDate,
  daysInMonth,
  FIRST_SUPPORTED_DATE,
  isSupportedDate,
  LAST_SUPPORTED_DATE,
  parseCalendarDate,
  partsOfDate,
} from '@/core/clock/calendar-date';
import type { SlotId } from '@/core/ia/ia';
import type { DateParts } from '@/core/l10n/date-format';
import { useMessages } from '@/core/l10n/messages-context';

const FIRST_YEAR = partsOfDate(FIRST_SUPPORTED_DATE).year;
const LAST_YEAR = partsOfDate(LAST_SUPPORTED_DATE).year;
/** 음력 한 달의 가장 많은 날수. */
const LUNAR_DAYS = 30;

/**
 * 생일. 양력과 음력을 서로 바꾸거나 그해에 윤달이 있는지는 여기서 판단하지 않습니다. 화면이 server에 물어
 * `leapMonth`와 `solarConfirm`으로 줍니다.
 */
export interface BirthDate extends DateParts {
  readonly calendar: 'solar' | 'lunar';
  /** 음력 윤달인지. */
  readonly isLeapMonth: boolean;
}

/**
 * 지원하는 범위(D41) 안인지. 양력은 날짜까지 보고 없는 날도 밖입니다. 음력은 해만 보고 나머지는 server가
 * 판단합니다.
 */
export function isSupportedBirthDate({ calendar, ...date }: BirthDate): boolean {
  if (calendar === 'lunar') return date.year >= FIRST_YEAR && date.year <= LAST_YEAR;
  const solar = parseCalendarDate(isoDate(date));
  return solar !== null && isSupportedDate(solar);
}

const twoDigits = (value: number) => String(value).padStart(2, '0');
const isoMonth = ({ year, month }: DateParts) =>
  `${String(year)}-${twoDigits(month)}` as CalendarMonth;
const isoDate = (date: DateParts) => `${isoMonth(date)}-${twoDigits(date.day)}`;

const lastDayOf = (date: DateParts, isLunar: boolean) =>
  isLunar ? LUNAR_DAYS : daysInMonth(isoMonth(date));

/** 달과 해를 바꿔 없어진 날은 그달 끝으로 맞춥니다. */
const withinMonth = <T extends DateParts>(date: T, isLunar: boolean): T => ({
  ...date,
  day: Math.min(date.day, lastDayOf(date, isLunar)),
});

interface MonthRow {
  readonly month: number;
  readonly isLeap: boolean;
}

/** 월 휠의 칸이 가리키는 달. 윤달은 그달 바로 다음 칸입니다. */
export function monthAt(index: number, leapMonth?: number): MonthRow {
  if (leapMonth === undefined || index < leapMonth) return { month: index + 1, isLeap: false };
  return { month: index, isLeap: index === leapMonth };
}

/** 달이 놓인 월 휠의 칸. */
export function monthIndexOf({ month, isLeap }: MonthRow, leapMonth?: number): number {
  if (leapMonth === undefined || month < leapMonth) return month - 1;
  if (month === leapMonth && !isLeap) return month - 1;
  return month;
}

/** 음력 생일의 확인 줄: 양력으로 바꾼 날짜나, 묻지 못했을 때의 문구. */
export type SolarConfirm = { isLoading: true } | { isLoading?: false; text: string };

/**
 * 생일 고르기(`date-picker`의 `birth`): 양력과 음력, 년, 월, 일 휠, 음력이면 양력 확인 줄.
 */
export function BirthDatePicker({
  value,
  onChange,
  leapMonth,
  solarConfirm,
  slotId,
}: {
  value: BirthDate;
  onChange: (value: BirthDate) => void;
  /** 음력일 때 그해 윤달이 든 달(1~12). 모르거나 없으면 월 휠은 12칸입니다. */
  leapMonth?: number | undefined;
  /** 음력일 때 휠 아래 확인 줄. */
  solarConfirm?: SolarConfirm | undefined;
  slotId?: SlotId | undefined;
}) {
  const { calendarSolar, calendarLunar } = useMessages();
  const isLunar = value.calendar === 'lunar';
  const change = (next: BirthDate) => {
    onChange(withinMonth(next, next.calendar === 'lunar'));
  };
  return (
    <View>
      <Segmented
        slotId={slotId}
        label={`${calendarSolar} ${calendarLunar}`}
        items={[
          { value: 'solar', label: calendarSolar },
          { value: 'lunar', label: calendarLunar },
        ]}
        selected={value.calendar}
        onChange={(calendar) => {
          change({ ...value, calendar, isLeapMonth: calendar === 'lunar' && value.isLeapMonth });
        }}
      />
      <View style={styles.wheels}>
        <DateWheels
          date={value}
          lastDay={lastDayOf(value, isLunar)}
          leapMonth={isLunar ? leapMonth : undefined}
          isLeapMonth={value.isLeapMonth}
          onChange={(changed) => {
            change({ ...value, ...changed });
          }}
        />
      </View>
      {isLunar && solarConfirm && <SolarConfirmLine {...solarConfirm} />}
    </View>
  );
}

function SolarConfirmLine(confirm: SolarConfirm) {
  const { colors } = useTheme();
  return (
    <View testID="date-picker-solar-confirm" style={styles.confirm}>
      {confirm.isLoading ? (
        <SkeletonBlock>
          <SkeletonTextLines type="captionLg" />
        </SkeletonBlock>
      ) : (
        // 글이 바뀔 때마다 새로 스밉니다.
        <SeepPresence key={confirm.text} present>
          <AppText type="captionLg" color={colors.textSecondary}>
            {confirm.text}
          </AppText>
        </SeepPresence>
      )}
    </View>
  );
}

/** 양력 날짜 고르기(`date-picker`의 `solar`, 일정 날짜). */
export function SolarDatePicker({
  value,
  onChange,
}: {
  value: CalendarDate;
  onChange: (value: CalendarDate) => void;
}) {
  const date = partsOfDate(value);
  return (
    <DateWheels
      date={date}
      lastDay={lastDayOf(date, false)}
      onChange={({ year, month, day }) => {
        const next = withinMonth({ ...date, year, month, day }, false);
        onChange(calendarDate(next.year, next.month, next.day));
      }}
    />
  );
}

/** 년, 월, 일 휠. 없는 날을 맞추는 일은 쓰는 쪽이 합니다. */
function DateWheels({
  date,
  lastDay,
  leapMonth,
  isLeapMonth = false,
  onChange,
}: {
  date: DateParts;
  lastDay: number;
  leapMonth?: number | undefined;
  isLeapMonth?: boolean;
  onChange: (changed: DateParts & { isLeapMonth: boolean }) => void;
}) {
  const messages = useMessages();
  const { year, month, day } = date;
  // 해를 바꿔 윤달이 없어졌으면 받은 윤달 표시는 보지 않습니다.
  const isLeap = isLeapMonth && month === leapMonth;
  const current = { year, month, day, isLeapMonth: isLeap };
  return (
    <WheelGroup>
      <Wheel
        testID="date-picker-year"
        flex={3}
        count={LAST_YEAR - FIRST_YEAR + 1}
        index={year - FIRST_YEAR}
        labelOf={(index) => messages.datePickerYearItem({ year: FIRST_YEAR + index })}
        onChange={(index) => {
          onChange({ ...current, year: FIRST_YEAR + index });
        }}
        label={messages.datePickerYearLabel}
      />
      <Wheel
        testID="date-picker-month"
        flex={2}
        count={leapMonth === undefined ? 12 : 13}
        index={monthIndexOf({ month, isLeap }, leapMonth)}
        labelOf={(index) => {
          const row = monthAt(index, leapMonth);
          return row.isLeap
            ? messages.datePickerLeapMonthValue({ month: row.month })
            : messages.datePickerMonthItem({ month: row.month });
        }}
        onChange={(index) => {
          const row = monthAt(index, leapMonth);
          onChange({ ...current, month: row.month, isLeapMonth: row.isLeap });
        }}
        label={messages.datePickerMonthLabel}
      />
      <Wheel
        testID="date-picker-day"
        flex={2}
        count={lastDay}
        index={day - 1}
        labelOf={(index) => messages.datePickerDayItem({ day: index + 1 })}
        onChange={(index) => {
          onChange({ ...current, day: index + 1 });
        }}
        label={messages.datePickerDayLabel}
      />
    </WheelGroup>
  );
}

const styles = StyleSheet.create({
  wheels: { marginTop: space.s12 },
  confirm: { marginTop: space.s8 },
});
