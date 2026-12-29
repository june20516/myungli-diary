import { calendarDate } from '@/core/clock/calendar-date';
import { fixedClock, noonClockOn, todayIn } from '@/core/clock/clock';
import { FALLBACK_TIMEZONE, pickKnownTimezone, wallTimeIn } from '@/core/clock/timezone';

const today = (instant: string, timezone: string) =>
  todayIn(fixedClock(new Date(instant)), timezone);

test.each([
  ['2026-10-13T15:30:00Z', 'Asia/Seoul', '2026-10-14'],
  ['2026-10-13T15:30:00Z', 'America/Los_Angeles', '2026-10-13'],
  ['2026-10-13T09:59:00Z', 'Pacific/Kiritimati', '2026-10-13'],
  ['2026-10-13T10:00:00Z', 'Pacific/Kiritimati', '2026-10-14'],
  // 뉴욕의 서머타임이 끝나는 날
  ['2026-11-01T03:59:00Z', 'America/New_York', '2026-10-31'],
  ['2026-11-01T04:01:00Z', 'America/New_York', '2026-11-01'],
  // 2024년에 UTC+5로 바뀐 것을 Android 14의 자료는 모릅니다
  ['2026-10-13T18:30:00Z', 'Asia/Almaty', '2026-10-13'],
])('%s의 %s 날짜는 %s입니다', (instant, timezone, expected) => {
  expect(today(instant, timezone)).toBe(expected);
});

test('모르는 시간대면 다른 시간대로 바꾸지 않고 던집니다', () => {
  expect(() => today('2026-10-13T15:30:00Z', 'Mars/Olympus')).toThrow(RangeError);
  expect(() => noonClockOn(calendarDate(2026, 10, 13), 'Mars/Olympus')).toThrow(RangeError);
});

test('벽시계는 기기 시간대와 상관없습니다', () => {
  expect(wallTimeIn(new Date('2026-03-07T17:30:12Z'), 'Asia/Seoul')).toEqual({
    year: 2026,
    month: 3,
    day: 8,
    hour: 2,
    minute: 30,
  });
});

test.each([
  ['Asia/Seoul', '2026-10-13T03:00:00.000Z'],
  ['America/New_York', '2026-10-13T16:00:00.000Z'],
])('noonClockOn은 %s의 정오에 멈춘 시계입니다', (timezone, expected) => {
  const clock = noonClockOn(calendarDate(2026, 10, 13), timezone);

  expect(clock.now().toISOString()).toBe(expected);
  expect(clock.advances).toBe(false);
});

test.each([
  [['Europe/Paris', 'Asia/Tokyo'], 'Europe/Paris', false],
  [[null, 'Asia/Tokyo'], 'Asia/Tokyo', false],
  [['Mars/Olympus', 'Asia/Tokyo'], 'Asia/Tokyo', true],
  [['Europe/Paris', 'Mars/Olympus'], 'Europe/Paris', false],
  [[null, 'Mars/Olympus'], FALLBACK_TIMEZONE, true],
  [[null, null], FALLBACK_TIMEZONE, false],
])('%j에서 %s를 고릅니다', (candidates, timezone, skippedUnknown) => {
  expect(pickKnownTimezone(candidates)).toEqual({ timezone, skippedUnknown });
});
