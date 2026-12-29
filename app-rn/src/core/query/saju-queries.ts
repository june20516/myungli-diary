import {
  hashKey,
  type Query,
  type QueryClient,
  type QueryKey,
  queryOptions,
} from '@tanstack/react-query';

import { AppError, UnexpectedError } from '../api/app-error';
import type { components } from '../api/gen/schema';
import { type CrashReporter, guardUnexpected } from '../platform/crash-reporter';
import { loadCacheFirst, writeCacheOrReport } from '../storage/cache-first';

import { refetchNow } from './query-client';

type Profile = components['schemas']['Profile'];
type EvidenceAccess = components['schemas']['EvidenceAccess'];

/** 화면이 그리는 사주 응답. */
export interface SajuView<Response> {
  readonly response: Response;
  /** server 응답을 받지 못해 캐시를 보이는 중인지. 응답을 기다리며 먼저 보이는 동안은 false입니다. */
  readonly stale: boolean;
  /** server가 이번에 확인한 값이 아니라 캐시에서 온 값인지. */
  readonly fromCache: boolean;
  /** 이 응답의 캐시 키. 프로필 사본이 없어 캐시를 쓰지 않았으면 null입니다. */
  readonly cacheKey: string | null;
  /** 받기 시작한 때의 `epoch`. 그 뒤에 바뀐 것은 이 응답이 모를 수 있습니다. */
  readonly epoch: number;
}

/** 오늘, 달력, 나의 사주처럼 프로필의 사주로 받는 응답 하나. */
export interface SajuSource<Response> {
  readonly queryKey: QueryKey;
  readonly cacheKeyOf: (profile: Profile) => Promise<string>;
  readonly fetch: () => Promise<Response>;
  readonly cached: (cacheKey: string) => Promise<Response | null>;
  readonly store: (cacheKey: string, response: Response) => Promise<void>;
  readonly epoch?: () => number;
  /** 보는 화면이 없어도 메모리에 둘지. 기본은 바로 버립니다. */
  readonly keepInMemory?: boolean;
}

type Keyed = Pick<SajuSource<unknown>, 'queryKey'>;

export type SajuQueries = ReturnType<typeof createSajuQueries>;

/**
 * 사주 응답을 "캐시 먼저, 그다음 server 응답"으로 받습니다(A24, A32, A56).
 *
 * 1. 기기 시간대를 프로필에 맞춥니다. 사본과 오늘이 그 결과를 따릅니다.
 * 2. 프로필 사본으로 캐시 키를 만듭니다. 사본이 없으면 캐시를 읽지도 쓰지도 않습니다.
 * 3. 캐시를 먼저 보이고 server 응답으로 바꿉니다. 연결이 안 되면 캐시를 `stale`로 남깁니다.
 *
 * 다시 시작하면 앞 요청의 늦은 응답은 버려지고, 앞 요청을 기다리던 쪽은 새 요청의 결과를 받습니다.
 */
export function createSajuQueries(options: {
  client: QueryClient;
  syncTimezone: () => Promise<void>;
  readProfile: () => Promise<Profile | null>;
  reporter: CrashReporter;
}) {
  const { client, syncTimezone, readProfile, reporter } = options;
  /** 지금 값이나 요청이 프로필 사본을 읽은 query. 사본이 바뀌면 다시 받습니다. */
  const profileReaders = new Set<string>();
  const skipCacheOnce = new Set<string>();

  async function cacheKeyFor<Response>(source: SajuSource<Response>): Promise<string | null> {
    // 사본을 읽지 못하면 사본이 없을 때처럼 캐시 없이 받습니다.
    const profile = await readProfile().catch(() => null);
    return profile && source.cacheKeyOf(profile);
  }

  const optionsOf = <Response>(source: SajuSource<Response>) =>
    queryOptions<SajuView<Response>>({
      queryKey: source.queryKey,
      ...(source.keepInMemory && { gcTime: Infinity }),
      queryFn: async ({ signal }) => {
        const hash = hashKey(source.queryKey);
        const skipsCache = skipCacheOnce.delete(hash);
        // 시간대를 맞추며 바뀐 사본으로는 다시 시작하지 않게, 맞춘 뒤부터 사본을 따릅니다.
        profileReaders.delete(hash);
        await syncTimezone();
        signal.throwIfAborted();
        profileReaders.add(hash);
        const cacheKey = await cacheKeyFor(source);
        signal.throwIfAborted();

        const epoch = source.epoch?.() ?? 0;
        const { value, stale } = await loadCacheFirst<Response>({
          reporter,
          fetch: async () => {
            signal.throwIfAborted();
            const response = await source.fetch();
            signal.throwIfAborted();
            return response;
          },
          ...(cacheKey !== null && {
            writeCache: (response) => source.store(cacheKey, response),
            ...(!skipsCache && { readCache: () => source.cached(cacheKey) }),
          }),
          onCached: (response) => {
            if (signal.aborted) return;
            client.setQueryData<SajuView<Response>>(source.queryKey, {
              response,
              stale: false,
              fromCache: true,
              cacheKey,
              epoch,
            });
          },
        });
        return { response: value, stale, fromCache: stale, cacheKey, epoch };
      },
    });

  /** 받는 중이어도 처음부터 다시 받습니다. 보는 화면이 없는 것은 버립니다. */
  function restart(predicate: (query: Query) => boolean): Promise<void> {
    const queries = client.getQueryCache().findAll({ predicate });
    const active = queries.filter((query) => query.isActive());
    for (const query of queries) {
      if (!active.includes(query)) client.getQueryCache().remove(query);
    }
    return refetchNow(client, active);
  }

  const isQueryOf =
    ({ queryKey }: Keyed) =>
    (query: Query) =>
      query.queryHash === hashKey(queryKey);

  /** 캐시를 건너뛰고 다시 받습니다(화면의 다시 시도). 실패는 이전 값과 함께 오류 상태로 남습니다. */
  function reload(source: Keyed): Promise<void> {
    if (client.getQueryCache().find(source)?.isActive())
      skipCacheOnce.add(hashKey(source.queryKey));
    return restart(isQueryOf(source));
  }

  /**
   * 받는 중이나 오류로 바꾸지 않고 다시 받습니다(잠금 해제 뒤). 실패하면 값은 그대로이고 부른 쪽에만 던집니다.
   * 지킬 값이 없거나 이미 받는 중이면 `reload`와 같습니다.
   */
  async function refreshQuietly<Response>(source: SajuSource<Response>): Promise<void> {
    const query = viewQueryOf(source);
    const view = query?.state.data;
    if (!query || !view || query.state.fetchStatus !== 'idle') {
      await reload(source);
      throwIfFailed(viewQueryOf(source));
      return;
    }

    const before = query.state;
    const epoch = source.epoch?.() ?? 0;
    const response = await source.fetch();
    // 그사이 다시 시작됐으면 받은 값을 버리고 그 결과를 따릅니다.
    const isSuperseded = () => query.state !== before;
    if (!isSuperseded() && view.cacheKey !== null) {
      const { cacheKey } = view;
      await writeCacheOrReport(() => source.store(cacheKey, response), reporter);
    }
    if (isSuperseded()) {
      await settle(query);
      throwIfFailed(query);
      return;
    }
    client.setQueryData<SajuView<Response>>(source.queryKey, {
      response,
      stale: false,
      fromCache: false,
      cacheKey: view.cacheKey,
      epoch,
    });
  }

  const viewQueryOf = <Response>({ queryKey }: SajuSource<Response>) =>
    client.getQueryCache().find<SajuView<Response>>({ queryKey });

  return {
    optionsOf,
    restart,
    reload,

    viewOf: <Response>({ queryKey }: SajuSource<Response>) =>
      client.getQueryData<SajuView<Response>>(queryKey),

    /** 프로필 사본이 바뀌었을 때 부릅니다. */
    profileChanged: (): Promise<void> => restart(({ queryHash }) => profileReaders.has(queryHash)),

    refreshQuietly,

    /**
     * `kind`의 응답 가운데 열람 상태가 `access`인 것을 조용히 다시 받습니다. 근거 열람 권한이 생기거나 끝난 뒤
     * 부릅니다. 보는 화면이 없는 것은 버려, 다음에 열 때 받게 합니다. 실패하면 보이던 값이 남습니다.
     */
    async refreshHeld<Response extends { readonly evidenceAccess: EvidenceAccess }>(
      [kind, access]: readonly [kind: string, access: EvidenceAccess],
      sourceOf: (id: never) => SajuSource<Response>,
    ): Promise<void> {
      const held = client.getQueryCache().findAll({
        queryKey: [kind],
        predicate: ({ state }) =>
          (state.data as SajuView<Response> | undefined)?.response.evidenceAccess === access,
      });
      await Promise.all(
        held.map(async (query) => {
          if (!query.isActive()) {
            client.getQueryCache().remove(query);
            return;
          }
          const source = sourceOf(query.queryKey[1] as never);
          await guardUnexpected(reporter, () => refreshQuietly(source)).catch(() => undefined);
        }),
      );
    },
  };
}

/** 진행 중인 요청이 끝나길 기다립니다. 다시 시작되면 새 요청까지 기다립니다. */
async function settle(query: {
  state: { fetchStatus: string };
  fetch: () => Promise<unknown>;
}): Promise<void> {
  if (query.state.fetchStatus !== 'idle') await query.fetch().catch(() => undefined);
}

function throwIfFailed(query: { state: { error: unknown } } | undefined): void {
  const error = query?.state.error;
  if (error) throw error instanceof AppError ? error : new UnexpectedError(error);
}
