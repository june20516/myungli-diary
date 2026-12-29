import type { components } from '@/core/api/gen/schema';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';
import { formatBirthClock } from '@/core/l10n/saju-labels';

type MergeProfileSummary = components['schemas']['MergeProfileSummary'];

/** 고르기 카드의 사주 요약. 한 줄에 들어가게 숫자 날짜입니다(V138). */
export function mergeSajuLine(
  messages: Messages,
  language: AppLanguage,
  { status, birth }: MergeProfileSummary,
): string {
  if (status === 'none' || !birth) return messages.accountChoiceSajuEmpty;
  const isLunar = birth.calendar === 'lunar';
  const isLeap = isLunar && birth.isLeapMonth;
  const day = {
    date: formatDate(language, 'yMd', birth.date),
    calendar: isLunar ? messages.calendarLunar : messages.calendarSolar,
  };
  const clock = birth.time.status === 'known' ? birth.time.value : undefined;
  if (!clock) {
    return isLeap
      ? messages.accountChoiceSajuNoTimeLeap(day)
      : messages.accountChoiceSajuNoTime(day);
  }
  const values = { ...day, time: formatBirthClock(language, clock) };
  return isLeap ? messages.accountChoiceSajuLeap(values) : messages.accountChoiceSaju(values);
}
