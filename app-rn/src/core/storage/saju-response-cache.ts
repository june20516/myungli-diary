import type { CrashReporter } from '../platform/crash-reporter';

import { writeCacheOrReport } from './cache-first';
import type { CacheKind, CacheStore } from './cache-store';
import { readCachedJson } from './cached-json';

import type { components } from '@/core/api/gen/schema';

/** 사주에서 나온 응답이 함께 갖는 값. */
interface SajuResponse {
  readonly evidenceAccess: components['schemas']['EvidenceAccess'];
  readonly rulesetVersion: string;
}

export type SajuResponseCache<Response extends SajuResponse> = ReturnType<
  typeof createSajuResponseCache<Response>
>;

/**
 * 오늘, 달력, 나의 사주 응답의 캐시. 키는 쓰는 쪽이 정합니다.
 * 캐시는 먼저 보이기용이고, 근거 열람 상태와 문장은 매번 server 응답으로 맞춥니다(A56).
 */
export function createSajuResponseCache<Response extends SajuResponse>(options: {
  kind: CacheKind;
  cache: CacheStore;
  reporter: CrashReporter;
}) {
  const { kind, cache, reporter } = options;
  return {
    /**
     * 받은 응답의 규칙 버전을 봅니다. 규칙이 바뀌었으면 옛 사주 캐시가 지워집니다.
     * 방금 받은 응답까지 지우지 않게 `store`보다 먼저 부릅니다.
     */
    observed: async (request: Promise<Response>): Promise<Response> => {
      const fresh = await request;
      await writeCacheOrReport(() => cache.observeRulesetVersion(fresh.rulesetVersion), reporter);
      return fresh;
    },

    /** 없거나 깨졌으면 null입니다. */
    cached: async (key: string) => (await readCachedJson(cache, kind, key)) as Response | null,

    store: (key: string, response: Response): Promise<void> =>
      cache.write(kind, key, JSON.stringify(response), {
        access: response.evidenceAccess,
        rulesetVersion: response.rulesetVersion,
      }),

    /** 잠긴 채 받아 둔 응답을 지웁니다. 근거 열람 권한이 생긴 뒤 부릅니다. */
    async dropLocked(): Promise<void> {
      await cache.remove(kind, await cache.lockedKeys(kind));
    },
  };
}
