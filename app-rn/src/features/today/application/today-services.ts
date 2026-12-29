import type { QueryClient } from '@tanstack/react-query';

import { createDailyRepository } from '../data/daily-repository';

import { dailySource } from './daily-query';
import { createReactions } from './reactions';

import type { ApiClient } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { SajuQueries, SajuView } from '@/core/query/saju-queries';
import type { CacheStore } from '@/core/storage/cache-store';

type Daily = components['schemas']['Daily'];

export type TodayServices = ReturnType<typeof createTodayServices>;

/** 한 계정의 그날 응답과 반응. */
export function createTodayServices(options: {
  api: ApiClient;
  cache: CacheStore;
  client: QueryClient;
  saju: SajuQueries;
  reporter: CrashReporter;
}) {
  const { client, saju, reporter } = options;
  const repository = createDailyRepository(options);
  const sourceOf = (date: CalendarDate) => dailySource(repository, date, () => reactions.epoch());
  const reactions = createReactions({
    repository,
    cacheKeyOf: (date) => saju.viewOf(sourceOf(date))?.cacheKey ?? null,
    reporter,
  });

  // 응답이 화면에 보이기 전에 반응을 맞춥니다.
  const stop = client.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    const [kind, date] = event.query.queryKey as readonly unknown[];
    if (kind === 'daily') {
      reactions.received(date as CalendarDate, event.query.state.data as SajuView<Daily>);
    }
  });

  return {
    sourceOf,
    /** 그날의 응답을 캐시 없이 받습니다. 오늘 화면이 들고 있는 값은 바뀌지 않습니다. */
    fetch: repository.fetch,
    reactions,
    /** 근거 열람 권한이 생긴 뒤, 잠긴 채 들고 있는 응답을 다시 받아 엽니다. */
    unlock: () => saju.refreshHeld(['daily', 'locked'], sourceOf),
    /** 권한이 끝난 뒤, 열린 채 들고 있는 응답을 다시 받아 잠급니다(D132). */
    relock: () => saju.refreshHeld(['daily', 'unlocked'], sourceOf),
    stop,
  };
}
