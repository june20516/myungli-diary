import type { components } from '@/core/api/gen/schema';

type DiarySummary = components['schemas']['DiarySummary'];

/** 하루에 쓸 수 있는 일기 수(D83 ②). 어긋나도 server가 422 `diary.day_full`로 막습니다. */
export const DIARY_DAY_LIMIT = 10;

/** 그날 일기를 쓰는 입구. 첫 일기, 한 편 더, 더 쓸 수 없음입니다. */
export type DiaryWriteEntry = 'first' | 'more' | 'full';

export function diaryWriteEntryOf(diaryCount: number): DiaryWriteEntry {
  if (diaryCount >= DIARY_DAY_LIMIT) return 'full';
  return diaryCount === 0 ? 'first' : 'more';
}

/** 같은 날의 일기들. 한 편 이상이고 쓴 순서입니다. */
export type DiaryGroup = readonly [DiarySummary, ...DiarySummary[]];

/** 날짜가 같은 이웃을 한 묶음으로 만듭니다(A72). 받은 순서는 바꾸지 않습니다. */
export function groupDiariesByDate(diaries: readonly DiarySummary[]): DiaryGroup[] {
  const groups: [DiarySummary, ...DiarySummary[]][] = [];
  for (const diary of diaries) {
    const last = groups.at(-1);
    if (last?.[0].date === diary.date) last.push(diary);
    else groups.push([diary]);
  }
  return groups;
}
