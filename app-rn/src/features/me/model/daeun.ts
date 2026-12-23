import type { components } from '@/core/api/gen/schema';

type Daeun = components['schemas']['Daeun'];

/** `year`가 속한 대운의 순번. 대운은 시작 해부터 다음 대운 전까지입니다. 첫 대운 전이면 null입니다. */
export function daeunIndexIn(daeun: Daeun, year: number): number | null {
  const index = daeun.periods.findLastIndex(({ startYear }) => startYear <= year);
  return index === -1 ? null : index;
}
