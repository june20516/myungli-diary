import type { components } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';
import type { SajuView } from '@/core/query/saju-queries';
import { type AsyncState, failedWithoutValue } from '@/design/components/feedback/screen-state';
import type { GlossaryNames } from '@/features/glossary/model/glossary-names';

type Schemas = components['schemas'];

/** 오늘 화면이 그리는 값. */
export interface TodayContent {
  readonly date: CalendarDate;
  readonly view: SajuView<Schemas['Daily']>;
  readonly names: GlossaryNames;
  /** 오늘 쓴 일기, 쓴 순서대로. 받지 못했으면 비어 있습니다. */
  readonly diaries: readonly Schemas['DiarySummary'][];
}

/** 오늘 화면이 기다리는 요청들. */
export interface TodayRequests {
  readonly daily: AsyncState<SajuView<Schemas['Daily']>>;
  readonly names: AsyncState<GlossaryNames>;
  readonly diaries: AsyncState<readonly Schemas['DiarySummary'][]>;
}

/**
 * 세 요청을 화면 하나의 값으로 묶습니다.
 *
 * 그날 응답과 이름 사전이 있어야 그립니다(A27). 일기도 기다려서, 이미 쓴 날이면 도장이 찍히는 움직임 없이 그립니다
 * (A69). 값이 생긴 뒤에는 그날 응답의 상태를 따릅니다.
 */
export function todayStateOf(
  date: CalendarDate,
  { daily, names, diaries }: TodayRequests,
): AsyncState<TodayContent> {
  if (daily.data && names.data && diaries.data) {
    return {
      ...daily,
      data: { date, view: daily.data, names: names.data, diaries: diaries.data },
    };
  }
  const failed = [daily, names].find(failedWithoutValue);
  return { data: undefined, error: failed?.error ?? null, isFetching: failed === undefined };
}
