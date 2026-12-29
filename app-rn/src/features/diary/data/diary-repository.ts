import { ProblemError } from '@/core/api/app-error';
import { type ApiClient, dataOf } from '@/core/api/client';
import type { components, operations } from '@/core/api/gen/schema';
import type { CalendarDate } from '@/core/clock/calendar-date';

type Schemas = components['schemas'];
type Diary = Schemas['Diary'];
type DiarySummary = Schemas['DiarySummary'];
type ListQuery = NonNullable<operations['listDiaries']['parameters']['query']>;

/** 한 번에 받을 수 있는 최대 수(계약 `limit`). */
const MAX_PAGE_SIZE = 100;

/** 기간의 일기를 이어 받는 쪽 수의 상한. 달력 격자 42일에 하루 10편이면 다섯 쪽입니다. */
const MAX_RANGE_PAGES = 5;

export type DiaryRepository = ReturnType<typeof createDiaryRepository>;

/** 일기. 기기에 저장하지 않습니다(A45). 초안은 `DiaryDraftStore`가 둡니다. */
export function createDiaryRepository(api: ApiClient) {
  /** 목록 한 쪽. 날짜는 최근부터, 같은 날은 쓴 순서입니다. */
  const page = (query: ListQuery): Promise<Schemas['DiaryList']> =>
    dataOf(api.GET('/v1/diaries', { params: { query } }));

  /** 기간의 일기를 끝까지 이어 받습니다. 같은 cursor가 다시 오면 멈춥니다. */
  async function allBetween(from: CalendarDate, to: CalendarDate): Promise<DiarySummary[]> {
    const items: DiarySummary[] = [];
    let cursor: string | undefined;
    for (let received = 0; received < MAX_RANGE_PAGES; received += 1) {
      const list = await page({ from, to, limit: MAX_PAGE_SIZE, ...(cursor && { cursor }) });
      items.push(...list.items);
      if (list.nextCursor === undefined || list.nextCursor === cursor) break;
      cursor = list.nextCursor;
    }
    return items;
  }

  return {
    page,

    /** 그날 쓴 일기. 쓴 순서입니다. */
    on: (date: CalendarDate): Promise<DiarySummary[]> => allBetween(date, date),

    /** 기간에 일기를 쓴 날짜(A33). */
    async datesBetween(from: CalendarDate, to: CalendarDate): Promise<ReadonlySet<CalendarDate>> {
      const items = await allBetween(from, to);
      return new Set(items.map(({ date }) => date as CalendarDate));
    },

    /** 없거나 지운 일기면 null입니다. */
    async find(id: string): Promise<Diary | null> {
      try {
        return await dataOf(api.GET('/v1/diaries/{id}', { params: { path: { id } } }));
      } catch (error) {
        if (error instanceof ProblemError && error.status === 404) return null;
        throw error;
      }
    },

    /**
     * 새 일기를 씁니다. `idempotencyKey`가 같으면 server가 같은 일기를 돌려주므로, 같은 내용을 다시 보낼 때 같은 값을 씁니다.
     * 질문을 뗐으면 `withoutGuideQuestion`만 보내고 고른 질문은 보내지 않습니다(D116).
     */
    create: (input: Schemas['DiaryInput'], idempotencyKey: string): Promise<Diary> =>
      dataOf(
        api.POST('/v1/diaries', {
          params: { header: { 'Idempotency-Key': idempotencyKey } },
          body: input,
        }),
      ),

    /** 본문을 바꿉니다. 없으면 404 `diary.not_found`입니다. */
    update: (id: string, body: string): Promise<Diary> =>
      dataOf(api.PUT('/v1/diaries/{id}', { params: { path: { id } }, body: { body } })),

    /** 이미 없으면 404 `diary.not_found`입니다. */
    async delete(id: string): Promise<void> {
      await api.DELETE('/v1/diaries/{id}', { params: { path: { id } } });
    },
  };
}
