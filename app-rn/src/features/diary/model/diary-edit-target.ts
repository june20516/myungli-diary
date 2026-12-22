import type { CalendarDate } from '@/core/clock/calendar-date';
import { dateOfQuery, firstOf, type QueryValue } from '@/core/ia/dated-path';

/** 일기 쓰기 화면이 여는 대상. 그 날의 새 일기이거나, 이미 있는 일기 한 편입니다. */
export type DiaryEditTarget =
  | { readonly kind: 'new'; readonly date: CalendarDate }
  | { readonly kind: 'existing'; readonly id: string };

/** `diary-edit` 경로가 여는 대상. `id`가 `date`보다 앞서고, 둘 다 읽을 수 없으면 오늘의 새 일기입니다. */
export function diaryEditTargetOf(
  query: { id?: QueryValue; date?: QueryValue },
  today: CalendarDate,
): DiaryEditTarget {
  const id = firstOf(query.id);
  if (id) return { kind: 'existing', id };
  return { kind: 'new', date: dateOfQuery(query.date) ?? today };
}
