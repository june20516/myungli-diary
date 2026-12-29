import type { DateParts } from '../l10n/date-format';

/**
 * 시간대 없는 달력 날짜(`YYYY-MM-DD`). server가 주고받는 모양 그대로입니다.
 *
 * 글자라서 `===`, `<`로 비교하고, Query key나 hook의 의존 값으로도 그대로 씁니다.
 */
export type CalendarDate = string & { readonly __brand: 'CalendarDate' };

/** 달력의 한 달(`YYYY-MM`). */
export type CalendarMonth = string & { readonly __brand: 'CalendarMonth' };

/** 지원하는 첫 날짜와 마지막 날짜(D41). 지원 범위의 경계는 여기에만 둡니다. */
export const FIRST_SUPPORTED_DATE = '1900-01-31' as CalendarDate;
export const LAST_SUPPORTED_DATE = '2099-12-31' as CalendarDate;

/** 달력으로 넘길 수 있는 첫 달과 마지막 달. 1900-01은 1일이 지원 범위 밖이라 뺍니다(A44). */
export const FIRST_SUPPORTED_MONTH = '1900-02' as CalendarMonth;
export const LAST_SUPPORTED_MONTH = '2099-12' as CalendarMonth;

const GRID_CELL_COUNT = 42;

/** 날짜를 만듭니다. 없는 날짜면 `RangeError`입니다. */
export function calendarDate(year: number, month: number, day: number): CalendarDate {
  const date = dateOfUtc(Date.UTC(year, month - 1, day));
  const { year: y, month: m, day: d } = partsOfDate(date);
  if (y !== year || m !== month || d !== day) {
    // 생년월일일 수 있어 값은 적지 않습니다(M17).
    throw new RangeError('없는 날짜입니다');
  }
  return date;
}

/** `YYYY-MM-DD` 글자를 읽습니다. 형식이 틀리거나 없는 날짜면 null입니다. */
export function parseCalendarDate(source: string): CalendarDate | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(source)) return null;
  const { year, month, day } = partsOfDate(source as CalendarDate);
  return dateOfUtc(Date.UTC(year, month - 1, day)) === source ? (source as CalendarDate) : null;
}

export function partsOfDate(date: CalendarDate): DateParts {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10)),
  };
}

/** `days`일 뒤(음수면 앞) 날짜. */
export function addDays(date: CalendarDate, days: number): CalendarDate {
  const { year, month, day } = partsOfDate(date);
  return dateOfUtc(Date.UTC(year, month - 1, day + days));
}

/** 요일 번호(일요일 0, 토요일 6). */
export function weekdayOf(date: CalendarDate): number {
  const { year, month, day } = partsOfDate(date);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export const isSupportedDate = (date: CalendarDate): boolean =>
  date >= FIRST_SUPPORTED_DATE && date <= LAST_SUPPORTED_DATE;

export const monthOf = (date: CalendarDate): CalendarMonth => date.slice(0, 7) as CalendarMonth;

export const firstDayOf = (month: CalendarMonth): CalendarDate => `${month}-01` as CalendarDate;

/** `months`달 뒤(음수면 앞) 달. */
export function addMonths(month: CalendarMonth, months: number): CalendarMonth {
  const { year, month: monthNumber } = partsOfDate(firstDayOf(month));
  return monthOf(dateOfUtc(Date.UTC(year, monthNumber - 1 + months, 1)));
}

/** 달의 일수. */
export const daysInMonth = (month: CalendarMonth): number =>
  partsOfDate(addDays(firstDayOf(addMonths(month, 1)), -1)).day;

/** 달력으로 넘기고 달 길흉을 물을 수 있는 달인지. 격자에는 범위 밖 날짜가 있을 수 있습니다. */
export const isSupportedMonth = (month: CalendarMonth): boolean =>
  month >= FIRST_SUPPORTED_MONTH && month <= LAST_SUPPORTED_MONTH;

/** 달력 격자의 날짜. 일요일에 시작하는 6주 42칸입니다. */
export function monthGridDays(month: CalendarMonth): CalendarDate[] {
  const first = firstDayOf(month);
  const start = addDays(first, -weekdayOf(first));
  return Array.from({ length: GRID_CELL_COUNT }, (_, index) => addDays(start, index));
}

/** 격자의 첫날과 마지막 날을 지원 범위 안으로 자른 것. server에 격자 범위로 물을 때 씁니다. */
export function supportedGridRange(month: CalendarMonth): { from: CalendarDate; to: CalendarDate } {
  const first = firstDayOf(month);
  const start = addDays(first, -weekdayOf(first));
  const end = addDays(start, GRID_CELL_COUNT - 1);
  return {
    from: start < FIRST_SUPPORTED_DATE ? FIRST_SUPPORTED_DATE : start,
    to: end > LAST_SUPPORTED_DATE ? LAST_SUPPORTED_DATE : end,
  };
}

const dateOfUtc = (timestamp: number): CalendarDate =>
  new Date(timestamp).toISOString().slice(0, 10) as CalendarDate;
