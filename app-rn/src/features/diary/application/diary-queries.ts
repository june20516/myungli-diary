import { infiniteQueryOptions, type QueryClient, queryOptions } from '@tanstack/react-query';

import type { DiaryRepository } from '../data/diary-repository';

import { OfflineError, ProblemError, TimeoutError } from '@/core/api/app-error';
import {
  type CalendarDate,
  type CalendarMonth,
  supportedGridRange,
} from '@/core/clock/calendar-date';
import { type CrashReporter, reportError } from '@/core/platform/crash-reporter';
import { isConnectivityError } from '@/core/storage/cache-first';
import { DIARY_STATS_KEY } from '@/features/me/application/diary-stats-query';

/** 목록 한 쪽의 수(A45). */
const PAGE_SIZE = 30;

/**
 * 일기 목록. `tag`가 있으면 그 태그의 일기만입니다.
 *
 * 메모리에만 둡니다. 모든 일기 목록은 탭을 오가도 남고, 태그 목록은 화면을 닫으면 버립니다.
 * 다음 쪽은 `fetchNextPage({ cancelRefetch: false })`로 받아야 같은 쪽을 두 번 묻지 않습니다.
 */
export const diaryPagesOptions = (
  diaries: DiaryRepository,
  tag: string | null,
  pageSize = PAGE_SIZE,
) =>
  infiniteQueryOptions({
    queryKey: ['diaries', 'pages', tag],
    queryFn: ({ pageParam: cursor }) =>
      diaries.page({
        limit: pageSize,
        ...(tag !== null && { tag }),
        ...(cursor !== null && { cursor }),
      }),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? null,
    ...(tag === null && { gcTime: Infinity }),
  });

/**
 * 그날의 일기. 날짜 시트와 오늘 화면의 일기 입구를 정합니다.
 * 받지 못하면 빈 목록이라 쓰기를 막지 않습니다. 응답을 읽지 못한 것처럼 예상 밖의 실패만 보고합니다.
 */
export const diariesOnOptions = (
  diaries: DiaryRepository,
  date: CalendarDate,
  reporter: CrashReporter,
) =>
  queryOptions({
    queryKey: ['diaries', 'on', date],
    queryFn: () =>
      diaries.on(date).catch((error: unknown) => {
        if (!isExpectedFailure(error)) reportError(reporter, error);
        return [];
      }),
  });

/**
 * 보이는 달의 격자에서 일기를 쓴 날짜(달력 도장, A33).
 * 받지 못하면 도장 없이 그리고, 연결 탓이 아니면 보고합니다.
 */
export const diaryDatesOptions = (
  diaries: DiaryRepository,
  month: CalendarMonth,
  reporter: CrashReporter,
) =>
  queryOptions({
    queryKey: ['diaries', 'dates', month],
    queryFn: () => {
      const { from, to } = supportedGridRange(month);
      return diaries.datesBetween(from, to).catch((error: unknown) => {
        if (!isConnectivityError(error)) reportError(reporter, error);
        return new Set<CalendarDate>() as ReadonlySet<CalendarDate>;
      });
    },
  });

/** 일기 한 편. 없거나 지운 일기, `id` 없이 연 화면은 null입니다. */
export const diaryOptions = (diaries: DiaryRepository, id: string | undefined) =>
  queryOptions({
    queryKey: ['diaries', 'one', id],
    queryFn: () => (id ? diaries.find(id) : null),
  });

/** 그날의 일기와 달력 도장을 다시 받습니다. 보는 화면이 없는 것은 다음에 열 때 받습니다. */
export async function refetchDiariesOf(client: QueryClient, date: CalendarDate): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: ['diaries', 'on', date] }),
    client.invalidateQueries({ queryKey: ['diaries', 'dates'] }),
  ]);
}

/**
 * 일기 한 편이 바뀐 뒤 그 일기를 보이는 곳을 모두 다시 받습니다. 새로 쓰거나 지웠으면(`isCountChanged`) 나 탭의
 * 집계도 받습니다(A119).
 */
export async function refetchChangedDiary(
  client: QueryClient,
  { id, date, isCountChanged }: { id: string; date: CalendarDate; isCountChanged: boolean },
): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: ['diaries', 'pages'] }),
    client.invalidateQueries({ queryKey: ['diaries', 'one', id] }),
    refetchDiariesOf(client, date),
    isCountChanged && client.invalidateQueries({ queryKey: DIARY_STATS_KEY }),
  ]);
}

/** 통신 환경이나 server가 알린 실패인지. */
const isExpectedFailure = (error: unknown): boolean =>
  error instanceof OfflineError || error instanceof TimeoutError || error instanceof ProblemError;
