import { calendarDate } from '@/core/clock/calendar-date';
import { datedPathOf, dateOfQuery, diaryPathOf } from '@/core/ia/dated-path';

test('날짜와 일기로 여는 경로', () => {
  expect(datedPathOf('diary-view', calendarDate(2026, 1, 5))).toBe('/diary-view?date=2026-01-05');
  expect(diaryPathOf('diary-edit', 'abc')).toBe('/diary-edit?id=abc');
});

test('읽을 수 없거나 지원 범위 밖인 날짜는 null입니다', () => {
  expect(dateOfQuery('2026-10-12')).toBe('2026-10-12');
  expect(dateOfQuery(['2026-10-12', '2026-10-13'])).toBe('2026-10-12');
  expect(dateOfQuery(undefined)).toBeNull();
  expect(dateOfQuery('nope')).toBeNull();
  expect(dateOfQuery('1900-01-30')).toBeNull();
});
