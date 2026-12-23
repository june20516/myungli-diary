import type { components } from '@/core/api/gen/schema';

type Position = components['schemas']['Position'];

/** 원국표 기둥의 천간과 지지 자리. */
export const chartColumns = {
  hour: { stem: 'hour_stem', branch: 'hour_branch' },
  day: { stem: 'day_stem', branch: 'day_branch' },
  month: { stem: 'month_stem', branch: 'month_branch' },
  year: { stem: 'year_stem', branch: 'year_branch' },
} as const satisfies Record<string, { stem: Position; branch: Position }>;

export type ChartColumn = keyof typeof chartColumns;
