import { type CalendarDate, partsOfDate } from '@/core/clock/calendar-date';
import { formatDate } from '@/core/l10n/date-format';
import type { AppLanguage, Messages } from '@/core/l10n/messages';

/** 날짜 머리의 날짜와 요일. */
export const solarTextOf = (
  date: CalendarDate,
  messages: Messages,
  language: AppLanguage,
): string =>
  messages.todayDateSolar({ date: formatDate(language, 'MMMMEEEEd', partsOfDate(date)) });
