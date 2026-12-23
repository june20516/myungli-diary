import type { components } from '@/core/api/gen/schema';

type Daily = components['schemas']['Daily'];

/**
 * 그날의 낮이 시작하는 순간(D122 ⑦). 밤 칩과 24시간 띠의 순서가 이때 바뀝니다.
 *
 * 낮 카드의 첫 시진이고, 시진이 없는 옛 규칙 버전의 응답이면 그날 한국 시각 07:30입니다(A140 ①).
 */
export function dayStartOf({ date, cards }: Daily): Date {
  const starts = (cards.focusTime.hours ?? []).map(({ start }) => Date.parse(start));
  return new Date(starts.length > 0 ? Math.min(...starts) : Date.parse(`${date}T07:30:00+09:00`));
}
