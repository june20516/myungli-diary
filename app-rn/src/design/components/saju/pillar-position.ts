import type { Messages } from '@/core/l10n/messages';

/** 사주의 네 기둥. 다른 만세력과 같은 순서로 놓습니다. */
export const pillarPositions = ['hour', 'day', 'month', 'year'] as const;

export type PillarPosition = (typeof pillarPositions)[number];

/** 기둥의 이름(시주, 일주, 월주, 연주). */
export const pillarNames = (m: Messages): Record<PillarPosition, string> => ({
  hour: m.sajuPillarHour,
  day: m.sajuPillarDay,
  month: m.sajuPillarMonth,
  year: m.sajuPillarYear,
});
