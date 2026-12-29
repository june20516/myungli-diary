import { type ApiClient, dataOf } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import type { CacheStore } from '@/core/storage/cache-store';
import { createSajuResponseCache } from '@/core/storage/saju-response-cache';

type Daily = components['schemas']['Daily'];

export type DailyRepository = ReturnType<typeof createDailyRepository>;

/** 그날 응답과 반응. 캐시 키는 `dailyKey`입니다(A24). */
export function createDailyRepository(options: {
  api: ApiClient;
  cache: CacheStore;
  reporter: CrashReporter;
}) {
  const { api } = options;
  const { observed, cached, store } = createSajuResponseCache<Daily>({ kind: 'daily', ...options });
  return {
    cached,
    store,

    fetch: (date: CalendarDate): Promise<Daily> =>
      observed(dataOf(api.GET('/v1/daily/{date}', { params: { path: { date } } }))),

    /** 문장에 반응을 남기거나 지웁니다. 캐시는 성공한 뒤 `patchCachedReaction`으로 고칩니다. */
    async setReaction(date: CalendarDate, slot: string, liked: boolean): Promise<void> {
      const params = { path: { date, slot } };
      if (liked) {
        await api.PUT('/v1/daily/{date}/slots/{slot}/reaction', {
          params,
          body: { reaction: 'like' },
        });
      } else {
        await api.DELETE('/v1/daily/{date}/slots/{slot}/reaction', { params });
      }
    },

    /** 캐시에 있는 그 슬롯의 문장을 모두 고칩니다(A25). 캐시가 없거나 깨졌으면 그대로 둡니다. */
    async patchCachedReaction(key: string, slot: string, liked: boolean): Promise<void> {
      const daily = await cached(key);
      if (daily) await store(key, withReaction(daily, slot, liked));
    },
  };
}

/** `slot` 문장의 반응이 좋아요인지. 그 슬롯이 없으면 null입니다. */
export function likedReactionOf(daily: Daily, slot: string): boolean | null {
  const last = slotTextsIn(daily, slot).at(-1);
  return last ? last.reaction === 'like' : null;
}

/** `slot` 문장의 반응을 바꾼 응답. 문장이 총운, 가이드, 카드 어디에 있든 찾습니다. */
export function withReaction(daily: Daily, slot: string, liked: boolean): Daily {
  const patched = JSON.parse(JSON.stringify(daily)) as Daily;
  for (const text of slotTextsIn(patched, slot)) {
    if (liked) text.reaction = 'like';
    else delete text.reaction;
  }
  return patched;
}

/** JSON 어디에 있든 `slot`이 같은 객체를 모읍니다. */
function slotTextsIn(node: unknown, slot: string): Record<string, unknown>[] {
  if (typeof node !== 'object' || node === null) return [];
  const nested = Object.values(node).flatMap((child) => slotTextsIn(child, slot));
  const object = node as Record<string, unknown>;
  return object.slot === slot ? [object, ...nested] : nested;
}
