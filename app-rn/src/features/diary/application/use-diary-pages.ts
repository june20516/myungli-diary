import { type InfiniteData, useInfiniteQuery } from '@tanstack/react-query';

import type { DiaryRepository } from '../data/diary-repository';

import { diaryPagesOptions } from './diary-queries';

import type { components } from '@/core/api/gen/schema';

type Tag = components['schemas']['Tag'];

/** 받은 쪽들. */
export type DiaryPages = InfiniteData<components['schemas']['DiaryList'], string | null>;

/** 다음 쪽의 상태. `none`이면 마지막 쪽까지 받았습니다. */
export type NextPage = 'none' | 'ready' | 'loading' | 'failed';

export const hasNoDiaries = ({ pages }: DiaryPages): boolean =>
  pages.every(({ items }) => items.length === 0);

/** 받은 쪽들의 일기에 붙은 태그. */
export const tagsInPages = (pages: DiaryPages | undefined): Tag[] =>
  pages?.pages.flatMap(({ items }) => items.flatMap(({ allTags }) => allTags)) ?? [];

/** 이어 받는 일기 목록. `tag`가 있으면 그 태그의 일기만입니다. */
export function useDiaryPages(diaries: DiaryRepository, tag: string | null) {
  const query = useInfiniteQuery(diaryPagesOptions(diaries, tag));
  const { data, error, isFetching, isFetchNextPageError } = query;
  return {
    // 다음 쪽만 받지 못했으면 받아 둔 목록은 지금 것이라, 화면의 오류로 보지 않습니다.
    state: { data, error: isFetchNextPageError ? null : error, isFetching },
    nextPage: nextPageOf(query),
    /** 처음 쪽부터 다시 받습니다. */
    reload: () => query.refetch(),
    /** 다음 쪽을 받습니다. 이미 받는 중이면 그대로 둡니다. */
    loadMore: () => void query.fetchNextPage({ cancelRefetch: false }),
  };
}

function nextPageOf(query: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
}): NextPage {
  if (query.isFetchingNextPage) return 'loading';
  if (query.isFetchNextPageError) return 'failed';
  return query.hasNextPage ? 'ready' : 'none';
}
