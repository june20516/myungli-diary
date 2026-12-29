import { UnexpectedError } from '@/core/api/app-error';
import type { ApiClient } from '@/core/api/client';
import type { components } from '@/core/api/gen/schema';
import type { AppLanguage } from '@/core/l10n/messages';
import { takeGraphemes } from '@/design/text/graphemes';

type City = components['schemas']['City'];

/** 계약 `q`의 최대 길이. */
const QUERY_MAX_LENGTH = 50;

export type CityRepository = ReturnType<typeof createCityRepository>;

/** 도시 검색(D29). 같은 질의는 바뀌었는지만 묻고, 그대로면(304) 앞서 받은 목록을 씁니다. 메모리에만 둡니다. */
export function createCityRepository(api: ApiClient) {
  const received = new Map<string, { etag: string; items: City[] }>();
  return {
    /** 앞뒤 공백을 빼고 50자까지 묻습니다. 비었으면 묻지 않고 빈 목록입니다. */
    async search(query: string, language: AppLanguage): Promise<City[]> {
      const q = takeGraphemes(query.trim(), QUERY_MAX_LENGTH);
      if (q === '') return [];
      const key = `${language}\n${q}`;
      const previous = received.get(key);
      const { data, response } = await api.GET('/v1/cities', {
        params: {
          query: { q, lang: language },
          ...(previous && { header: { 'If-None-Match': previous.etag } }),
        },
      });
      if (response.status === 304 && previous) return previous.items;
      if (!data) throw new UnexpectedError(new Error('빈 응답'));

      const etag = response.headers.get('ETag');
      if (etag === null) received.delete(key);
      else received.set(key, { etag, items: data.items });
      return data.items;
    },
  };
}
