import { GlossaryNames } from '../model/glossary-names';

import { UnexpectedError } from '@/core/api/app-error';
import type { ApiClient } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { AppLanguage } from '@/core/l10n/messages';
import type { CrashReporter } from '@/core/platform/crash-reporter';
import { isConnectivityError, writeCacheOrReport } from '@/core/storage/cache-first';
import type { CacheStore } from '@/core/storage/cache-store';
import { readCachedJson } from '@/core/storage/cached-json';

interface CachedGlossary {
  readonly etag: string | null;
  readonly body: components['schemas']['Glossary'];
}

export type GlossaryRepository = ReturnType<typeof createGlossaryRepository>;

/** 이름 사전을 ETag로 받아 언어마다 캐시에 둡니다. */
export function createGlossaryRepository(options: {
  api: ApiClient;
  cache: CacheStore;
  reporter: CrashReporter;
}) {
  const { api, cache, reporter } = options;

  return {
    /** 캐시가 있으면 바뀌었는지만 묻고, 그대로거나(304) 연결이 안 되면 캐시를 씁니다. */
    async load(language: AppLanguage): Promise<GlossaryNames> {
      const cached = (await readCachedJson(cache, 'glossary', language)) as CachedGlossary | null;
      const { data, response } = await api
        .GET('/v1/glossary', {
          params: {
            query: { lang: language },
            ...(cached?.etag && { header: { 'If-None-Match': cached.etag } }),
          },
        })
        .catch((error: unknown) => {
          if (cached && isConnectivityError(error)) return { data: cached.body, response: null };
          throw error;
        });
      if (response === null) return new GlossaryNames(data);
      if (response.status === 304) {
        if (!cached) throw new UnexpectedError(new Error('캐시 없이 304를 받았습니다'));
        return new GlossaryNames(cached.body);
      }
      if (!data) throw new UnexpectedError(new Error('빈 응답'));

      const fresh: CachedGlossary = { etag: response.headers.get('ETag'), body: data };
      await writeCacheOrReport(
        // 용어집은 근거 잠금과 무관해, 잠금이 풀릴 때 지우는 대상에 들지 않게 합니다.
        () => cache.write('glossary', language, JSON.stringify(fresh), { access: 'unlocked' }),
        reporter,
      );
      return new GlossaryNames(data);
    },
  };
}
