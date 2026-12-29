import { queryOptions } from '@tanstack/react-query';

import { type ApiClient, dataOf } from '@/core/api/client';

export const DIARY_STATS_KEY = ['diary-stats'] as const;

/** 나 탭의 일기 회고 집계(A119). 기기에 두지 않아 화면을 열 때마다 받습니다. 새 일기를 쓰거나 지우면 다시 받습니다. */
export const diaryStatsOptions = (api: ApiClient) =>
  queryOptions({
    queryKey: DIARY_STATS_KEY,
    queryFn: () => dataOf(api.GET('/v1/diary-stats')),
  });
