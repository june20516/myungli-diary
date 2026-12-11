// 문장 검토 도구 요청 자취(AQ6): 요청 있는 줄마다 이전, 요청(시각 순), 지금을 모으고, 보기로 줄을 고르는지.
import { describe, expect, it } from "vitest";
import { createCopyMatcher, type CopyEntry } from "../src/review/copy-index.ts";
import type { StoredReviewItem } from "../src/review/store.ts";
import { currentCopy, DEFAULT_REVIEW_VIEW, groupByKey, isReviewView, requestsForKeys, requestTrail, shownInView } from "../src/review/trail.ts";

const COPY: readonly CopyEntry[] = [
  { key: "ui.title", value: "새해 목표 찾기" },
  { key: "ui.statCount", value: "지금까지 {n}명이 참여했어요" },
  { key: "results[a].name", value: "첫 10km 완주" },
];
const matcher = createCopyMatcher(COPY);

const item = (key: string, createdAt: string, overrides: Partial<StoredReviewItem> = {}): StoredReviewItem => ({
  testId: "new-year-resolution-v2",
  key,
  state: "start",
  resultId: null,
  original: "",
  kind: "edit",
  text: "",
  memo: "",
  id: `${key}@${createdAt}`,
  createdAt,
  status: "open",
  ...overrides,
});

describe("보기", () => {
  it("기본은 조치한 것만", () => {
    expect(DEFAULT_REVIEW_VIEW).toBe("acted");
    expect(isReviewView("all")).toBe(true);
    expect(isReviewView("done")).toBe(false);
  });

  it("조치한 것만은 요청 있는 줄, 요청 없는 것만은 요청 없는 줄, 전체는 모두", () => {
    expect([shownInView("acted", 0), shownInView("acted", 2)]).toEqual([false, true]);
    expect([shownInView("untouched", 0), shownInView("untouched", 1)]).toEqual([true, false]);
    expect([shownInView("all", 0), shownInView("all", 1)]).toEqual([true, true]);
  });
});

describe("요청 모으기", () => {
  it("여러 키로 저장한 요청도 키 하나로 찾고, 같은 요청은 한 번, 시각 순", () => {
    const late = item("ui.title", "2026-12-11T02:00:00.000Z");
    const early = item("ui.title, results[a].name", "2026-12-11T01:00:00.000Z");
    const other = item("ui.statCount", "2026-12-11T00:00:00.000Z");
    expect(requestsForKeys(["ui.title"], [late, other, early])).toEqual([early, late]);
    expect(requestsForKeys(["ui.title", "results[a].name"], [late, early])).toEqual([early, late]);
    expect(requestsForKeys(["ui.none"], [late])).toEqual([]);
  });

  it("모은 요청은 저장한 키별로, 첫 요청 시각 순 묶음", () => {
    const groups = groupByKey([
      item("ui.title", "2026-12-11T03:00:00.000Z"),
      item("results[a].name", "2026-12-11T01:00:00.000Z"),
      item("ui.title", "2026-12-11T02:00:00.000Z"),
    ]);
    expect(groups.map((group) => [group.key, group.items.map((entry) => entry.createdAt)])).toEqual([
      ["results[a].name", ["2026-12-11T01:00:00.000Z"]],
      ["ui.title", ["2026-12-11T02:00:00.000Z", "2026-12-11T03:00:00.000Z"]],
    ]);
  });
});

describe("자취", () => {
  it("요청이 없으면 없음", () => {
    expect(requestTrail(["ui.title"], [], "새해 목표 찾기", matcher)).toBeNull();
  });

  it("이전은 첫 요청의 문장, 지금이 원고와 다르면 바뀜", () => {
    const first = item("results[a].name", "2026-12-11T01:00:00.000Z", { original: "10km 완주", text: "첫 10km 완주" });
    const second = item("results[a].name", "2026-12-11T02:00:00.000Z", { original: "10km 완주", kind: "feedback", memo: "숫자 앞에 꾸밈" });
    const trail = requestTrail(["results[a].name"], [second, first], currentCopy(["results[a].name"], matcher), matcher);
    expect(trail).toEqual({ before: "10km 완주", requests: [first, second], now: "첫 10km 완주", unchanged: false });
  });

  it("이전 문장이 지금 원고와 같으면 그대로", () => {
    const trail = requestTrail(["ui.title"], [item("ui.title", "2026-12-11T01:00:00.000Z", { original: "새해 목표 찾기", kind: "regenerate" })], "새해 목표 찾기", matcher);
    expect(trail?.unchanged).toBe(true);
  });

  it("치환 자리만 다른 화면 글은 같은 원고로 봄", () => {
    const trail = requestTrail(["ui.statCount"], [item("ui.statCount", "2026-12-11T01:00:00.000Z", { original: "지금까지 12명이 참여했어요" })], "지금까지 40명이 참여했어요", matcher);
    expect(trail?.unchanged).toBe(true);
  });

  it("원고에서 키가 사라지면 지금은 없음", () => {
    expect(currentCopy(["ui.gone"], matcher)).toBeNull();
    const trail = requestTrail(["ui.gone"], [item("ui.gone", "2026-12-11T01:00:00.000Z", { original: "옛 문장" })], null, matcher);
    expect(trail).toMatchObject({ now: null, unchanged: false });
  });

  it("여러 키면 원고에 있는 첫 키의 문장", () => {
    expect(currentCopy(["ui.gone", "results[a].name"], matcher)).toBe("첫 10km 완주");
  });
});
