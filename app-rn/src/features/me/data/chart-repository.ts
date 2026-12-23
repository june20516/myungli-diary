import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { CacheStore } from '@/core/storage/cache-store';
import { createSajuResponseCache } from '@/core/storage/saju-response-cache';

type Chart = components['schemas']['Chart'];

export type ChartRepository = ReturnType<typeof createChartRepository>;

/** 나의 사주. 캐시 키는 `chartKey`입니다. */
export function createChartRepository(options: {
  api: ApiClient;
  cache: CacheStore;
  reporter: CrashReporter;
}) {
  const { observed, ...cache } = createSajuResponseCache<Chart>({ kind: 'chart', ...options });
  return { ...cache, fetch: () => observed(dataOf(options.api.GET('/v1/chart'))) };
}
