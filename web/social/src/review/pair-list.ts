// 문장 검토 도구 짝 문장 목록(빠른 검토): 신년 취미 "내 결과, 친구 링크로 와서 풂" 상태의 짝 문장을 화면 흐름 없이 원고에서 바로 펴고,
// 거르고, 요청 문서를 화면 흐름에서 남길 때와 같은 모양으로 만듭니다. 브라우저에서도 쓰므로 Node API를 쓰지 않습니다.
import { REQUEST_KINDS, REQUEST_KIND_LABEL, type RequestKind, type ReviewItem } from "./export.ts";
import type { StoredReviewItem } from "./store.ts";
import { shownInView, type ReviewView } from "./trail.ts";

/** 짝 문장이 보이는 검토 상태 id(plan.ts의 친구 링크 상태). 목록에서 남긴 요청도 이 상태로 남깁니다. */
export const PAIR_STATE_ID = "result-mine-friend";

/** 원고의 짝 하나(writing 생성물 `pairs[]`). 짝은 a, b 순서 하나로만 있습니다. */
export interface PairLine {
  readonly a: string;
  readonly b: string;
  readonly line: string;
}

/** 목록의 행 하나. mine이 요청 문서의 resultId(화면 흐름의 내 결과)입니다. */
export interface PairRow {
  readonly mine: string;
  readonly friend: string;
  /** 원고 키 `pairs[a|b].line`(화면 흐름의 문장 목록과 같은 표기). */
  readonly key: string;
  /** 화면에 그려지는 문장. */
  readonly original: string;
}

export const pairKey = (pair: Pick<PairLine, "a" | "b">): string => `pairs[${pair.a}|${pair.b}].line`;

/** 화면 흐름이 읽는 글(`innerText`, 줄바꿈 규칙 normal)과 같게: 빈칸을 하나로 모으고 앞뒤를 자릅니다. 짝 문장에는 치환 자리가 없습니다. */
export const screenLine = (line: string): string => line.replace(/\s+/g, " ").trim();

/**
 * 목록 행. mine이 null(전체)이면 짝마다 한 행(내 결과 = a), 결과 하나면 그 결과가 든 짝마다 한 행(내 결과 = 그 결과).
 * 결과 목록 순서로 내 결과, 친구 결과 차례로 늘어놓습니다.
 */
export function pairRows(pairs: readonly PairLine[], resultIds: readonly string[], mine: string | null): PairRow[] {
  const order = new Map(resultIds.map((id, index) => [id, index]));
  const rank = (id: string): number => order.get(id) ?? resultIds.length;
  const rows = pairs.flatMap((pair): PairRow[] => {
    const base = { key: pairKey(pair), original: screenLine(pair.line) };
    if (mine === null) return [{ mine: pair.a, friend: pair.b, ...base }];
    if (pair.a === mine) return [{ mine, friend: pair.b, ...base }];
    if (pair.b === mine) return [{ mine, friend: pair.a, ...base }];
    return [];
  });
  return rows.sort((x, y) => rank(x.mine) - rank(y.mine) || rank(x.friend) - rank(y.friend));
}

/** 원고 키마다 그 키로 남은 요청(같은 문장이 여러 키면 쉼표로 이은 키도 나눠 셈). */
export function requestsByKey(items: readonly StoredReviewItem[]): ReadonlyMap<string, readonly StoredReviewItem[]> {
  const byKey = new Map<string, StoredReviewItem[]>();
  for (const item of items) {
    for (const key of item.key.split(", ")) byKey.set(key, [...(byKey.get(key) ?? []), item]);
  }
  return byKey;
}

export interface PairFilter {
  /** 보기(조치한 것만, 전체, 요청 없는 것만). 화면 문장 목록과 같은 보기입니다. */
  readonly view: ReviewView;
  /** 문장이나 결과 이름에 든 글(빈칸 무시). 빈 글이면 거르지 않음. */
  readonly query: string;
}

const compact = (text: string): string => text.replace(/\s/g, "").toLowerCase();

export function filterPairRows(
  rows: readonly PairRow[],
  filter: PairFilter,
  requests: ReadonlyMap<string, readonly unknown[]>,
  names: ReadonlyMap<string, string>,
): PairRow[] {
  const query = compact(filter.query);
  return rows.filter((row) => {
    if (!shownInView(filter.view, requests.get(row.key)?.length ?? 0)) return false;
    if (query === "") return true;
    return [row.original, names.get(row.mine) ?? row.mine, names.get(row.friend) ?? row.friend, row.mine, row.friend].some((text) => compact(text).includes(query));
  });
}

/** 행에 붙이는 요청 표시. 요청이 없으면 빈 글. 예: `요청 2: 고침 1, 피드백 1 (처리됨 1)`. */
export function requestSummary(items: readonly StoredReviewItem[]): string {
  if (items.length === 0) return "";
  const kinds = REQUEST_KINDS.flatMap((kind) => {
    const count = items.filter((item) => item.kind === kind).length;
    return count === 0 ? [] : [`${REQUEST_KIND_LABEL[kind]} ${count}`];
  });
  const done = items.filter((item) => item.status === "done").length;
  return `요청 ${items.length}: ${kinds.join(", ")}${done > 0 ? ` (처리됨 ${done})` : ""}`;
}

/** 목록 행에서 남기는 요청. 화면 흐름의 친구 링크 상태에서 그 짝 문장으로 남길 때와 같은 문서입니다. */
export function pairRequest(testId: string, row: PairRow, kind: RequestKind, text: string, memo: string): ReviewItem {
  return {
    testId,
    key: row.key,
    state: PAIR_STATE_ID,
    resultId: row.mine,
    original: row.original,
    kind,
    text: kind === "edit" ? text : "",
    memo,
  };
}
