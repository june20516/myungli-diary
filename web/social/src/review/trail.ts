// 문장 검토 도구 요청 자취(AQ6): 요청이 있는 줄마다 이전 문장, 남긴 요청(모두, 시각 순), 지금 문장을 한데 모읍니다.
// 보기(조치한 것만, 전체, 요청 없는 것만)로 줄을 고릅니다. 브라우저에서도 쓰므로 Node API를 쓰지 않습니다.
import type { CopyMatcher } from "./copy-index.ts";
import type { StoredReviewItem } from "./store.ts";

export const REVIEW_VIEWS = ["acted", "all", "untouched"] as const;
export type ReviewView = (typeof REVIEW_VIEWS)[number];

/** 보기 이름. 작업 도구라 writing 원고가 아닙니다. */
export const REVIEW_VIEW_LABEL: Readonly<Record<ReviewView, string>> = { acted: "조치한 것만", all: "전체", untouched: "요청 없는 것만" };

/** 검토를 다시 볼 때 바뀐 줄부터 보도록 기본은 요청이 있는 줄만입니다. */
export const DEFAULT_REVIEW_VIEW: ReviewView = "acted";

export const isReviewView = (value: string): value is ReviewView => (REVIEW_VIEWS as readonly string[]).includes(value);

/** 그 보기에서 요청 수가 requestCount인 줄을 보이는지. */
export function shownInView(view: ReviewView, requestCount: number): boolean {
  if (view === "acted") return requestCount > 0;
  if (view === "untouched") return requestCount === 0;
  return true;
}

/** 요청 문서의 원고 키 목록(같은 문장이 여러 키면 쉼표로 이어 저장함). */
export const requestKeys = (item: Pick<StoredReviewItem, "key">): readonly string[] => item.key.split(", ");

const byCreatedAt = (a: StoredReviewItem, b: StoredReviewItem): number => a.createdAt.localeCompare(b.createdAt);

/** 원고 키 중 하나라도 걸린 요청(같은 요청은 한 번), 작성 시각 순. */
export function requestsForKeys(keys: readonly string[], items: readonly StoredReviewItem[]): StoredReviewItem[] {
  const wanted = new Set(keys);
  return items.filter((item) => requestKeys(item).some((key) => wanted.has(key))).sort(byCreatedAt);
}

export interface RequestTrail {
  /** 처음 요청할 때 화면 문장. */
  readonly before: string;
  /** 그 줄의 요청 전부, 작성 시각 순. */
  readonly requests: readonly StoredReviewItem[];
  /** 지금 문장. 원고에서 그 키가 사라졌으면 null. */
  readonly now: string | null;
  /** 이전 문장이 지금 원고와 같은지(치환 자리는 틀로 견줌). */
  readonly unchanged: boolean;
}

/**
 * 줄 하나의 자취. 요청이 없으면 null. 같음 판정은 이전 문장이 지금 원고의 그 키 문장(틀이면 틀)에 들어맞는지로 봅니다.
 * 그래서 이름처럼 치환 자리만 다른 화면 글도 같은 원고로 봅니다.
 */
export function requestTrail(keys: readonly string[], items: readonly StoredReviewItem[], now: string | null, matcher: CopyMatcher): RequestTrail | null {
  const requests = requestsForKeys(keys, items);
  const first = requests[0];
  if (first === undefined) return null;
  const before = first.original;
  const unchanged = now !== null && matcher.match(before).some((key) => keys.includes(key));
  return { before, requests, now, unchanged };
}

/** 원고 키의 지금 문장. 여러 키면 원고에 있는 첫 키. 모두 없으면 null. */
export function currentCopy(keys: readonly string[], matcher: CopyMatcher): string | null {
  for (const key of keys) {
    const entry = matcher.entries.find((candidate) => candidate.key === key);
    if (entry) return entry.value;
  }
  return null;
}

export interface KeyGroup {
  readonly key: string;
  readonly items: readonly StoredReviewItem[];
}

/** 모은 요청을 저장한 원고 키별로 묶습니다. 묶음 순서는 그 키의 첫 요청 시각 순입니다. */
export function groupByKey(items: readonly StoredReviewItem[]): KeyGroup[] {
  const groups = new Map<string, StoredReviewItem[]>();
  for (const item of [...items].sort(byCreatedAt)) groups.set(item.key, [...(groups.get(item.key) ?? []), item]);
  return [...groups].map(([key, grouped]) => ({ key, items: grouped }));
}
