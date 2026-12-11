// 문장 검토 도구 짝 문장 목록(빠른 검토): 원고에서 편 행이 화면 흐름과 같은 문장, 키, 내 결과를 쓰고, 요청 문서가 기존 모양 그대로인지.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WRITING_SOCIAL_DIR } from "../src/config/paths.ts";
import { createCopyMatcher, flattenCopy } from "../src/review/copy-index.ts";
import { reviewPageData } from "../src/review/page-data.ts";
import { filterPairRows, PAIR_STATE_ID, pairRequest, pairRows, requestSummary, requestsByKey, screenLine } from "../src/review/pair-list.ts";
import { reviewStates } from "../src/review/plan.ts";
import type { StoredReviewItem } from "../src/review/store.ts";

const HOBBY = "new-year-hobby-v2";
const data = reviewPageData(HOBBY);
const resultIds = data.results.map((result) => result.id);
const names = new Map(data.results.map((result) => [result.id, result.name]));

const stored = (key: string, overrides: Partial<StoredReviewItem> = {}): StoredReviewItem => ({
  testId: HOBBY,
  key,
  state: PAIR_STATE_ID,
  resultId: null,
  original: "",
  kind: "edit",
  text: "",
  memo: "",
  id: key,
  createdAt: "2026-12-11T00:00:00.000Z",
  status: "open",
  ...overrides,
});

describe("짝 문장 행", () => {
  const all = pairRows(data.pairs, resultIds, null);

  it("전체는 짝마다 한 행(결과 쌍마다, 자기 자신과의 짝 포함)", () => {
    expect(all).toHaveLength((resultIds.length * (resultIds.length + 1)) / 2);
    expect(new Set(all.map((row) => row.key)).size).toBe(all.length);
  });

  it("행의 키와 문장은 화면 흐름이 화면 글에서 찾는 키와 글과 같음", () => {
    const json = JSON.parse(readFileSync(join(WRITING_SOCIAL_DIR, HOBBY, "ko.json"), "utf8"));
    const matcher = createCopyMatcher(flattenCopy(json));
    const wrong = all.filter((row) => matcher.match(row.original).join(", ") !== row.key);
    expect(wrong).toEqual([]);
    // 짝 문장에는 치환 자리, 빗금, 겹친 빈칸이 없어 화면 글이 원고 값 그대로입니다.
    expect(data.pairs.filter((pair) => screenLine(pair.line) !== pair.line || /[{}/]/.test(pair.line))).toEqual([]);
  });

  it("짝 문장 상태는 검토 상태 목록의 친구 링크 상태", () => {
    const state = reviewStates(HOBBY, data.questionCount).find((entry) => entry.id === PAIR_STATE_ID);
    expect(state).toMatchObject({ kind: "flow", friend: true });
  });

  it("전체는 내 결과(a), 친구 결과 순서로 결과 목록 차례", () => {
    const rank = (id: string): number => resultIds.indexOf(id);
    const sorted = [...all].sort((x, y) => rank(x.mine) - rank(y.mine) || rank(x.friend) - rank(y.friend));
    expect(all).toEqual(sorted);
    expect(all.every((row) => row.key === `pairs[${row.mine}|${row.friend}].line`)).toBe(true);
  });

  it("내 결과로 거르면 그 결과가 든 짝마다 한 행이고 내 결과가 그 결과(키는 원고 순서 그대로)", () => {
    const mine = resultIds[3] ?? "";
    const rows = pairRows(data.pairs, resultIds, mine);
    expect(rows).toHaveLength(resultIds.length);
    expect(rows.every((row) => row.mine === mine)).toBe(true);
    expect(rows.map((row) => row.friend)).toEqual(resultIds);
    const before = rows.find((row) => row.friend === resultIds[0]);
    expect(before?.key).toBe(`pairs[${resultIds[0]}|${mine}].line`);
  });
});

describe("거르기와 요청 표시", () => {
  const rows = pairRows(data.pairs, resultIds, null);
  const [first, second] = rows;
  if (first === undefined || second === undefined) throw new Error("행이 모자람");
  const items = [stored(first.key), stored(first.key, { id: "x", kind: "feedback", status: "done" }), stored(`ui.title, ${second.key}`, { id: "y" })];
  const byKey = requestsByKey(items);

  it("보기: 조치한 것만은 요청 있는 짝, 요청 없는 것만은 그 나머지, 전체는 모두", () => {
    const acted = filterPairRows(rows, { view: "acted", query: "" }, byKey, names);
    expect(acted.map((row) => row.key)).toEqual([first.key, second.key]);
    const left = filterPairRows(rows, { view: "untouched", query: "" }, byKey, names);
    expect(left).toHaveLength(rows.length - 2);
    expect(left.some((row) => row.key === first.key || row.key === second.key)).toBe(false);
    expect(filterPairRows(rows, { view: "all", query: "" }, byKey, names)).toHaveLength(rows.length);
  });

  it("검색은 문장과 결과 이름에서 빈칸 없이 찾음", () => {
    const word = first.original.replace(/\s/g, "").slice(0, 6);
    expect(filterPairRows(rows, { view: "all", query: word }, byKey, names)).toContainEqual(first);
    const name = names.get(second.friend) ?? "";
    expect(filterPairRows(rows, { view: "all", query: name }, byKey, names).every((row) => [row.mine, row.friend].some((id) => (names.get(id) ?? "").includes(name)))).toBe(true);
  });

  it("요청 수와 종류, 처리됨", () => {
    expect(requestSummary(byKey.get(first.key) ?? [])).toBe("요청 2: 고침 1, 피드백 1 (처리됨 1)");
    expect(requestSummary([])).toBe("");
    expect(requestSummary(byKey.get(second.key) ?? [])).toBe("요청 1: 고침 1");
  });
});

describe("요청 문서", () => {
  it("화면 흐름의 친구 링크 상태에서 남길 때와 같은 필드와 값", () => {
    const mine = resultIds[5] ?? "";
    const row = pairRows(data.pairs, resultIds, mine).find((entry) => entry.friend === resultIds[0]);
    if (row === undefined) throw new Error("행 없음");
    expect(pairRequest(HOBBY, row, "edit", "고친 문장", "메모")).toEqual({
      testId: HOBBY,
      key: `pairs[${resultIds[0]}|${mine}].line`,
      state: "result-mine-friend",
      resultId: mine,
      original: row.original,
      kind: "edit",
      text: "고친 문장",
      memo: "메모",
    });
    expect(pairRequest(HOBBY, row, "regenerate", "무시", "").text).toBe("");
  });

  it("신년 목표에는 짝이 없음", () => {
    expect(reviewPageData("new-year-resolution-v2").pairs).toEqual([]);
  });
});
