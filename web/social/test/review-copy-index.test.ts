// 문장 검토 도구 원고 펴기와 화면 글 찾기(AQ2-WB3).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WRITING_SOCIAL_DIR } from "../src/config/paths.ts";
import { compactText, createCopyMatcher, flattenCopy, templatePattern } from "../src/review/copy-index.ts";
import { fillCopy, slashLines } from "../src/text/josa.ts";

describe("flattenCopy", () => {
  it("id, 짝, 엮기 항목은 그 이름으로, 나머지는 번호로 키를 만들고 항목 표시 칸은 뺌", () => {
    const entries = flattenCopy({
      ui: { title: "제목", empty: "" },
      results: [{ id: "hiking", category: "out", name: "등산" }],
      pairs: [{ a: "x", b: "y", case: "same", line: "같이" }],
      weave: [{ main: "body", side: "mind", line: "엮기" }],
      questions: [{ text: "문항", options: ["가", "나"] }],
    });
    expect(entries).toEqual([
      { key: "ui.title", value: "제목" },
      { key: "results[hiking].name", value: "등산" },
      { key: "pairs[x|y].line", value: "같이" },
      { key: "weave[body|mind].line", value: "엮기" },
      { key: "questions[0].text", value: "문항" },
      { key: "questions[0].options[0]", value: "가" },
      { key: "questions[0].options[1]", value: "나" },
    ]);
  });
});

describe("화면 글 찾기", () => {
  const matcher = createCopyMatcher([
    { key: "ui.a", value: "같은 글" },
    { key: "ui.b", value: "같은 글" },
    { key: "ui.share", value: "내 취미는 {hobby:이}야" },
    { key: "ui.progress", value: "열두 문항 중 {n}번째" },
    { key: "ui.slash", value: "첫 줄/둘째 줄" },
  ]);

  it("같은 문장은 키를 모두 돌려줌", () => {
    expect(matcher.match("같은  글")).toEqual(["ui.a", "ui.b"]);
  });

  it("틀은 채워진 문장과 조사 형태까지 견줌", () => {
    expect(matcher.match(fillCopy("내 취미는 {hobby:이}야", { hobby: "뜨개질" }))).toEqual(["ui.share"]);
    expect(matcher.match(fillCopy("내 취미는 {hobby:이}야", { hobby: "등산" }))).toEqual(["ui.share"]);
    expect(matcher.match("내 취미는 등산을야")).toEqual([]);
    expect(matcher.match("열두 문항 중 3번째")).toEqual(["ui.progress"]);
  });

  it("빗금 줄은 줄마다 나뉘어 그려져도 이어서 견줌", () => {
    expect(matcher.match(slashLines("첫 줄/둘째 줄").join("\n"))).toEqual(["ui.slash"]);
  });

  it("없는 글과 빈 글은 빈 배열", () => {
    expect(matcher.match("없는 글")).toEqual([]);
    expect(matcher.match("  ")).toEqual([]);
  });

  it("자리표시자가 없으면 틀 정규식이 없음", () => {
    expect(templatePattern("그냥 글")).toBeNull();
    expect(compactText(" a / b ")).toBe("ab");
  });
});

describe.each(["new-year-resolution-v2", "new-year-hobby-v2"])("%s 생성물", (testId) => {
  const json = JSON.parse(readFileSync(join(WRITING_SOCIAL_DIR, testId, "ko.json"), "utf8"));
  const entries = flattenCopy(json);

  it("키가 겹치지 않음", () => {
    expect(new Set(entries.map((entry) => entry.key)).size).toBe(entries.length);
  });

  it("모든 문장이 자기 키로 찾아짐(틀은 채운 예로)", () => {
    const matcher = createCopyMatcher(entries);
    const missing = entries.filter((entry) => {
      const filled = entry.value.replace(/\{(\w+)(?::([^}]+))?\}/g, (_, _name: string, josa?: string) => `값${josa ?? ""}`);
      return !matcher.match(filled).includes(entry.key);
    });
    expect(missing).toEqual([]);
  });
});

describe("신년 취미 v2 친구와 나 칸(짝 문장)", () => {
  const json = JSON.parse(readFileSync(join(WRITING_SOCIAL_DIR, "new-year-hobby-v2", "ko.json"), "utf8")) as {
    readonly results: readonly { readonly id: string }[];
    readonly pairs: readonly { readonly a: string; readonly b: string; readonly line: string }[];
  };
  const matcher = createCopyMatcher(flattenCopy(json));

  it("자기 자신과의 짝까지 결과 쌍마다 짝 문장이 하나씩 있음", () => {
    const count = json.results.length;
    expect(json.pairs).toHaveLength((count * (count + 1)) / 2);
    expect(json.pairs.filter((pair) => pair.a === pair.b)).toHaveLength(count);
  });

  it("화면의 짝 문장은 그 짝의 키 하나로만 찾아짐(요청 key로 짝이 구분됨)", () => {
    const wrong = json.pairs.filter((pair) => matcher.match(pair.line).join() !== `pairs[${pair.a}|${pair.b}].line`);
    expect(wrong).toEqual([]);
  });
});
