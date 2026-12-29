import flutterDates from '../../fixtures/l10n/flutter-dates.json';

import {
  type DateStyle,
  formatDate,
  formatMonthAndWeekday,
  formatTime,
  formatTime24,
} from '@/core/l10n/date-format';
import type { AppLanguage } from '@/core/l10n/messages';

// Flutter 앱의 `DateFormat`(intl 0.20.3)이 낸 글자입니다. 언어 → 서식 → 시각 → 글자.

const cases = Object.entries(flutterDates).flatMap(([language, styles]) =>
  Object.entries(styles).map(
    ([style, texts]) => [language as AppLanguage, style, Object.entries(texts)] as const,
  ),
);

function format(language: AppLanguage, style: string, iso: string): string {
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0] = iso.split(/[-T:]/).map(Number);
  if (style === 'jm') return formatTime(language, { hour, minute });
  if (style === 'Hm') return formatTime24({ hour, minute }, language);
  return formatDate(language, style as DateStyle, { year, month, day });
}

test.each(cases)('%s %s: Flutter 앱과 같은 글자입니다', (language, style, texts) => {
  expect(texts.length).toBeGreaterThan(0);
  for (const [iso, expected] of texts) expect(format(language, style, iso)).toBe(expected);
});

test('음력 2월 30일처럼 양력에 없는 날도 숫자 그대로 씁니다', () => {
  const date = { year: 1990, month: 2, day: 30 };

  expect(formatDate('ko', 'yMd', date)).toBe('1990. 2. 30.');
  expect(formatDate('en', 'yMMMMd', date)).toBe('February 30, 1990');
});

test('월과 요일', () => {
  const date = { year: 2026, month: 12, day: 23 };

  expect(formatMonthAndWeekday('ko', date)).toBe('12월 수요일');
  expect(formatMonthAndWeekday('en', date)).toBe('December Wednesday');
  expect(formatMonthAndWeekday('ja', date)).toBe('12月 水曜日');
});

test('언어를 주지 않은 24시간 시각은 늘 두 자리입니다', () => {
  expect(formatTime24({ hour: 7, minute: 5 })).toBe('07:05');
});
