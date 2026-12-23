import type { ChartRepository } from '../data/chart-repository';

import type { components } from '@/core/api/gen/schema';
import { supportedLanguageOf } from '@/core/l10n/app-locale';
import type { SajuSource } from '@/core/query/saju-queries';
import { chartKey } from '@/core/storage/cache-store';
import { sajuFingerprint } from '@/core/storage/saju-fingerprint';

type Schemas = components['schemas'];
type Chart = Schemas['Chart'];
type PersonalReading = Schemas['PersonalReading'];

/** 나의 사주(A56). 세운 표가 해마다 바뀌어 `year`(오늘의 연도)마다 따로 받습니다. */
export const chartSource = (repository: ChartRepository, year: number): SajuSource<Chart> => ({
  queryKey: ['chart', year],
  cacheKeyOf: async (profile) =>
    chartKey({
      fingerprint: await sajuFingerprint(profile),
      language: supportedLanguageOf(profile.language),
      year,
    }),
  fetch: repository.fetch,
  cached: repository.cached,
  store: repository.store,
});

/** 누른 용어의 개인 해석(A58). 주지 않은 조건은 보지 않습니다. 잠겼거나 원고가 없으면 null입니다. */
export function personalReadingOf(
  chart: Chart,
  target: Pick<PersonalReading, 'kind'> &
    Partial<Pick<PersonalReading, 'position' | 'index' | 'shinsal'>>,
): PersonalReading | null {
  const matches = (reading: PersonalReading) =>
    reading.kind === target.kind &&
    (['position', 'index', 'shinsal'] as const).every(
      (field) => target[field] === undefined || reading[field] === target[field],
    );
  return chart.personalReadings?.find(matches) ?? null;
}

/** 태어난 시간을 모른 채 계산됐는지. */
export const isChartTimeUnknown = (chart: Chart): boolean =>
  chart.pillars.hour === undefined || chart.notices.some(({ code }) => code === 'time_unknown');
