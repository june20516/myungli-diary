import {
  addDays,
  addMonths,
  type CalendarMonth,
  calendarDate,
  daysInMonth,
  FIRST_SUPPORTED_DATE,
  FIRST_SUPPORTED_MONTH,
  isSupportedDate,
  isSupportedMonth,
  LAST_SUPPORTED_DATE,
  LAST_SUPPORTED_MONTH,
  monthGridDays,
  monthOf,
  parseCalendarDate,
  partsOfDate,
  supportedGridRange,
  weekdayOf,
} from '@/core/clock/calendar-date';

const month = (value: string) => value as CalendarMonth;

describe('날짜', () => {
  test('만들고 읽으면 같은 날짜입니다', () => {
    expect(calendarDate(2026, 1, 5)).toBe('2026-01-05');
    expect(parseCalendarDate('2026-10-13')).toBe(calendarDate(2026, 10, 13));
    expect(partsOfDate(calendarDate(2026, 10, 13))).toEqual({ year: 2026, month: 10, day: 13 });
  });

  test.each(['2026-02-30', '2026-13-01', '2026-1-1', 'abc', '', '2026-00-10', '2026-10-13T00:00'])(
    '형식이 틀리거나 없는 날짜는 읽지 않습니다: %s',
    (source) => {
      expect(parseCalendarDate(source)).toBeNull();
    },
  );

  test('없는 날짜는 만들 수 없습니다', () => {
    expect(() => calendarDate(2026, 2, 30)).toThrow(RangeError);
  });

  test('크기 비교가 날짜 순서와 같습니다', () => {
    expect(calendarDate(2026, 3, 5) < calendarDate(2026, 3, 9)).toBe(true);
    expect(calendarDate(2026, 3, 31) < calendarDate(2026, 4, 1)).toBe(true);
    expect(calendarDate(2026, 12, 31) < calendarDate(2027, 1, 1)).toBe(true);
  });

  test('addDays는 윤일과 해를 넘습니다', () => {
    expect(addDays(calendarDate(2024, 2, 28), 1)).toBe('2024-02-29');
    expect(addDays(calendarDate(2026, 12, 31), 1)).toBe('2027-01-01');
    expect(addDays(calendarDate(2027, 1, 1), -1)).toBe('2026-12-31');
    expect(addDays(calendarDate(2024, 3, 1), -1)).toBe('2024-02-29');
  });

  test('요일은 일요일이 0입니다', () => {
    expect(weekdayOf(calendarDate(2026, 10, 16))).toBe(5);
    expect(weekdayOf(calendarDate(2026, 10, 18))).toBe(0);
  });

  test('1900-01-31부터 2099-12-31까지 지원합니다(D41)', () => {
    expect(isSupportedDate(calendarDate(1900, 1, 30))).toBe(false);
    expect(isSupportedDate(FIRST_SUPPORTED_DATE)).toBe(true);
    expect(isSupportedDate(LAST_SUPPORTED_DATE)).toBe(true);
    expect(isSupportedDate(calendarDate(2100, 1, 1))).toBe(false);
  });
});

describe('달', () => {
  test('일수', () => {
    expect(daysInMonth(month('2024-02'))).toBe(29);
    expect(daysInMonth(month('2026-02'))).toBe(28);
    expect(daysInMonth(month('2026-12'))).toBe(31);
  });

  test('다음 달과 이전 달은 해를 넘습니다', () => {
    expect(addMonths(month('2026-12'), 1)).toBe('2027-01');
    expect(addMonths(month('2026-01'), -1)).toBe('2025-12');
    expect(monthOf(calendarDate(2026, 10, 16))).toBe('2026-10');
  });

  test('2026-10의 격자는 9월 27일 일요일부터 11월 7일까지 42칸입니다', () => {
    const days = monthGridDays(month('2026-10'));

    expect(days).toHaveLength(42);
    expect([days[0], days.at(-1)]).toEqual(['2026-09-27', '2026-11-07']);
  });

  test('1일이 일요일인 달의 격자는 그날부터입니다', () => {
    expect(monthGridDays(month('2026-02'))[0]).toBe('2026-02-01');
  });

  test('1900-02부터 2099-12까지 지원합니다(A44)', () => {
    expect(isSupportedMonth(FIRST_SUPPORTED_MONTH)).toBe(true);
    expect(isSupportedMonth(addMonths(FIRST_SUPPORTED_MONTH, -1))).toBe(false);
    expect(isSupportedMonth(LAST_SUPPORTED_MONTH)).toBe(true);
    expect(isSupportedMonth(addMonths(LAST_SUPPORTED_MONTH, 1))).toBe(false);
  });

  test('묻는 범위는 격자를 지원 날짜 안으로 자른 것입니다', () => {
    expect(monthGridDays(FIRST_SUPPORTED_MONTH)[0]).toBe('1900-01-28');
    expect(supportedGridRange(FIRST_SUPPORTED_MONTH).from).toBe(FIRST_SUPPORTED_DATE);
    expect(supportedGridRange(LAST_SUPPORTED_MONTH).to).toBe(LAST_SUPPORTED_DATE);
    expect(supportedGridRange(month('2026-10'))).toEqual({ from: '2026-09-27', to: '2026-11-07' });
  });
});
