import { createChartRepository } from '../data/chart-repository';

import { chartSource } from './chart-query';

import type { ApiClient } from '@/core/api/client';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import type { SajuQueries, SajuView } from '@/core/query/saju-queries';
import type { CacheStore } from '@/core/storage/cache-store';

export type ChartServices = ReturnType<typeof createChartServices>;

/** 한 계정의 나의 사주. */
export function createChartServices(options: {
  api: ApiClient;
  cache: CacheStore;
  saju: SajuQueries;
  reporter: CrashReporter;
}) {
  const { saju, reporter } = options;
  const repository = createChartRepository(options);
  const sourceOf = (year: number) => chartSource(repository, year);
  return {
    sourceOf,

    /** 근거 열람 권한이 생긴 뒤, 잠긴 채 저장한 것을 지우고 잠긴 채 보이는 것을 다시 받습니다(A56). */
    async forgetLocked(): Promise<void> {
      try {
        await repository.dropLocked();
      } catch (error) {
        reportError(reporter, error);
      }
      await saju.restart(({ queryKey, state }) => {
        const view = state.data as SajuView<{ evidenceAccess: string }> | undefined;
        return queryKey[0] === 'chart' && view?.response.evidenceAccess === 'locked';
      });
    },

    /** 권한이 끝난 뒤, 열린 채 보이는 것을 다시 받아 잠급니다(D132). */
    relock: (): Promise<void> => saju.refreshHeld(['chart', 'unlocked'], sourceOf),
  };
}
