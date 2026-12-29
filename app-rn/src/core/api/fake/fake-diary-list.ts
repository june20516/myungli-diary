import type { components } from '../gen/schema';

import { dateRangeOf, invalid } from './fake-problem';

type DiaryList = components['schemas']['DiaryList'];
type DiarySummary = components['schemas']['DiarySummary'];

const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;
/** 대역이 내주는 `nextCursor`의 앞머리. 뒤는 다음 쪽이 시작하는 자리입니다. */
const CURSOR_PREFIX = 'fake-offset-';

/** 요청한 날짜 범위의 한 쪽. 날짜는 최근 순, 같은 날은 쓴 순서입니다. */
export function diaryPage(entries: readonly DiarySummary[], query: URLSearchParams): DiaryList {
  const { from, to } = dateRangeOf(query);
  const limit = limitOf(query.get('limit'));
  const start = offsetOf(query.get('cursor'));

  const items = entries
    .filter(({ date }) => (from === null || date >= from) && (to === null || date <= to))
    .sort(compareEntries);
  const end = start + limit;
  return {
    items: items.slice(start, end),
    ...(end < items.length && { nextCursor: `${CURSOR_PREFIX}${String(end)}` }),
  };
}

function compareEntries(a: DiarySummary, b: DiarySummary): number {
  if (a.date !== b.date) return a.date > b.date ? -1 : 1;
  // `...:00Z`와 `...:00.001Z`가 섞이므로 글자가 아니라 시각으로 견줍니다.
  const byCreatedAt = Date.parse(a.createdAt) - Date.parse(b.createdAt);
  return byCreatedAt || (a.id < b.id ? -1 : 1);
}

function limitOf(value: string | null): number {
  if (value === null) return DEFAULT_LIMIT;
  const limit = Number(value);
  if (!Number.isInteger(limit)) throw invalid('limit', 'type', `limit는 정수여야 합니다: ${value}`);
  if (limit < 1) throw invalid('limit', 'minimum', 'limit는 1 이상입니다.');
  if (limit > MAX_LIMIT) {
    throw invalid('limit', 'maximum', `limit는 ${String(MAX_LIMIT)} 이하입니다.`);
  }
  return limit;
}

function offsetOf(cursor: string | null): number {
  if (cursor === null) return 0;
  const offset = new RegExp(`^${CURSOR_PREFIX}(\\d+)$`).exec(cursor)?.[1];
  // 계약에 전용 code가 없습니다.
  if (offset === undefined) {
    throw invalid('cursor', 'format', `대역이 준 cursor가 아닙니다: ${cursor}`);
  }
  return Number(offset);
}
