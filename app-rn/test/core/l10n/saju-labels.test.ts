import { messagesByLanguage } from '@/core/l10n/messages';
import { birthCalendarTag, formatBirthClock } from '@/core/l10n/saju-labels';

const { ko } = messagesByLanguage;

test.each([
  ['solar', false, '양력'],
  ['lunar', false, '음력'],
  ['lunar', true, '음력 윤달'],
  // 양력이면 윤달 표시가 와도 양력입니다.
  ['solar', true, '양력'],
] as const)('달력 꼬리표: %s, 윤달 %s → %s', (calendar, isLeapMonth, expected) => {
  expect(birthCalendarTag(ko, { calendar, isLeapMonth })).toBe(expected);
});

test('태어난 시각은 언어의 모양으로, 형식이 다르면 그대로 씁니다', () => {
  expect(formatBirthClock('ko', '14:30')).toBe('오후 2:30');
  expect(formatBirthClock('ja', '08:30')).toBe('8:30');
  expect(formatBirthClock('ko', '모름')).toBe('모름');
});
