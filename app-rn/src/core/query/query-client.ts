import {
  CancelledError,
  hashKey,
  type Query,
  QueryCache,
  QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import { type CrashReporter, reportUnlessAppError } from '../platform/crash-reporter';

/**
 * 앱의 QueryClient. 메모리만 맡고, 기기에 남기는 응답은 `cached_responses` 표가 맡습니다(AQ7-A6).
 *
 * - 스스로 다시 받지 않습니다. 실패는 오류로 남고, 화면의 다시 시도나 다시 들어올 때만 받습니다.
 * - 보는 화면이 없으면 바로 버립니다. 다시 들어오면 기기의 캐시를 먼저 보이고 새로 받습니다.
 * - 예상 밖 오류는 여기 한 곳에서 보고합니다(A181 ③).
 */
export const createAppQueryClient = (reporter: CrashReporter): QueryClient =>
  new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (!(error instanceof CancelledError)) reportUnlessAppError(reporter, error);
      },
    }),
    defaultOptions: {
      queries: {
        retry: false,
        // 연결 여부는 요청해 보고 압니다. 그래야 오프라인에서도 기기의 캐시를 읽습니다.
        networkMode: 'always',
        staleTime: Infinity,
        gcTime: 0,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
      },
    },
  });

/**
 * 로그아웃하거나 계정이 바뀌면 부릅니다. 받아 둔 값을 모두 버리고, 받는 중인 응답도 쓰지 않습니다.
 * 보고 있는 화면은 값이 없는 상태에서 다시 받습니다. 앞 계정의 값이 다음 계정에게 보이지 않게 하는 것입니다(#1345).
 * `keep`에 적은 것은 그대로 둡니다.
 */
export async function forgetReceived(
  client: QueryClient,
  { keep = [] }: { keep?: readonly QueryKey[] } = {},
): Promise<void> {
  const kept = new Set(keep.map(hashKey));
  const predicate = ({ queryHash }: Query) => !kept.has(queryHash);
  client.removeQueries({ type: 'inactive', predicate });
  await client.resetQueries({ predicate });
}

/**
 * 받는 중이어도 처음부터 다시 받습니다. 앞 요청의 늦은 응답은 버려집니다. 실패하면 받아 둔 값은 남습니다.
 *
 * `invalidateQueries`는 값이 없는 요청이 진행 중이면 그 요청을 그대로 두어, 저장하기 전의 응답이 남을 수 있습니다.
 */
export async function refetchNow(client: QueryClient, queries: readonly Query[]): Promise<void> {
  // 취소하면 query의 상태가 바뀌므로, 조건이 아니라 정해 둔 대상으로 고릅니다.
  const predicate = (query: Query) => queries.includes(query);
  void client.cancelQueries({ predicate }, { silent: true });
  await client.refetchQueries({ predicate });
}
