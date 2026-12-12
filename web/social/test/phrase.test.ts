// 줄바꿈 구 묶음(design v2.md 6절, AQ6-DS2): design `tools/test_quiz_slots.py`의 `phrase_groups` 예 전부와 web 표시 규칙.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { WRITING_SOCIAL_DIR } from "../src/config/paths.ts";
import { fillCopy } from "../src/text/josa.ts";
import { bindCopy, bindPhrases, NO_BREAK_SPACE, phraseGroups, unbindPhrases } from "../src/text/phrase.ts";

describe("phraseGroups(design 시험 예)", () => {
  it("수(숫자 어절, 수 관형사)는 다음 어절과 한 덩어리", () => {
    expect(phraseGroups("비상금 100만 원 만들기")).toEqual(["비상금", "100만 원", "만들기"]);
    expect(phraseGroups("읽고 싶던 책 한 권 담기")).toEqual(["읽고", "싶던", "책", "한 권", "담기"]);
    expect(phraseGroups("첫 주 1,000원")).toEqual(["첫 주", "1,000원"]);
    // 수 관형사 "두"는 보조 용언 "두"(두기)로 앞에 붙지 않음
    expect(phraseGroups("친구 두 명")).toEqual(["친구", "두 명"]);
  });

  it("의존 명사, '대해' 같은 말, 보조 용언은 앞 어절에 붙음", () => {
    expect(phraseGroups("마지막으로, 나에 대해 알려 주세요")).toEqual(["마지막으로,", "나에 대해", "알려 주세요"]);
    expect(phraseGroups("할 수 있어요")).toEqual(["할 수", "있어요"]);
    expect(phraseGroups("같이 걸어 보기")).toEqual(["같이", "걸어 보기"]);
    // 본동사 "보다", 오행 "수", "수다", 주(週)는 붙이지 않음
    expect(phraseGroups("바다만 보면 얼굴 보고")).toEqual(["바다만", "보면", "얼굴", "보고"]);
    expect(phraseGroups("모자란 수 매주 수다")).toEqual(["모자란", "수", "매주", "수다"]);
    expect(phraseGroups("필라테스 주 2회")).toEqual(["필라테스", "주", "2회"]);
  });

  it("기호와 이모지는 앞 어절에 붙음", () => {
    expect(phraseGroups("찰떡 궁합! 💞")).toEqual(["찰떡", "궁합! 💞"]);
    expect(phraseGroups("꽤 다른 우리 ..")).toEqual(["꽤", "다른", "우리 .."]);
  });

  it("이어지면 셋까지 한 덩어리", () => {
    expect(phraseGroups("다시 볼 수 있어요")).toEqual(["다시", "볼 수", "있어요"]);
    expect(phraseGroups("물 2 리터 더")).toEqual(["물", "2 리터", "더"]);
    expect(phraseGroups("어릴 때 한 번")).toEqual(["어릴 때", "한 번"]);
  });
});

describe("bindPhrases", () => {
  const nb = (text: string): string => text.replaceAll("_", NO_BREAK_SPACE);

  it("덩어리 안 띄어쓰기만 U+00A0", () => {
    expect(bindPhrases("비상금 100만 원 만들기")).toBe(nb("비상금 100만_원 만들기"));
    expect(bindPhrases("마지막으로, 나에 대해 알려 주세요")).toBe(nb("마지막으로, 나에_대해 알려_주세요"));
  });

  it("덩어리 사이 공백 모양과 줄바꿈 글자, 빗금은 그대로", () => {
    expect(bindPhrases("  책  한 권\n대해 볼 수 있어요/좋아 ")).toBe(nb("  책  한_권\n대해_볼_수 있어요/좋아 "));
    // 빗금으로 붙은 글은 한 어절("수/있어요"는 의존 명사 "수"가 아님, 기준 구현과 같음)
    expect(bindPhrases("볼 수/있어요")).toBe("볼 수/있어요");
  });

  it("이미 묶은 글에 다시 써도 같고, 되돌리면 원문", () => {
    const text = "읽고 싶던 책 한 권 장바구니에 담기, 나에 대해 알려 주세요 💞";
    const bound = bindPhrases(text);
    expect(bindPhrases(bound)).toBe(bound);
    expect(unbindPhrases(bound)).toBe(text);
  });

  it("원고 JSON은 글만 바뀌고 모양은 그대로", () => {
    expect(bindCopy({ a: ["한 권", 3, null, { b: "나에 대해" }], c: true })).toEqual({ a: [`한${NO_BREAK_SPACE}권`, 3, null, { b: `나에${NO_BREAK_SPACE}대해` }], c: true });
  });
});

/**
 * 화면은 미리 묶은 틀을 미리 묶은 값으로 채웁니다(design은 채운 뒤 묶음). 값 안 묶음("펴 두기")은 조사가 붙은 뒤("펴 두기로")에도
 * 남아 더 묶일 수 있지만, 채운 뒤 묶어야 할 자리는 하나도 빠지지 않아야 합니다.
 */
describe("v2 원고의 틀 문장: 채운 뒤 묶을 자리는 미리 묶어 채운 글에서도 모두 묶임", () => {
  type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };
  const strings = (value: Json): string[] =>
    typeof value === "string" ? [value] : value !== null && typeof value === "object" ? Object.values(value).flatMap((item) => strings(item as Json)) : [];

  it.each(["new-year-resolution-v2", "new-year-hobby-v2"])("%s", (testId) => {
    const copy = JSON.parse(readFileSync(join(WRITING_SOCIAL_DIR, testId, "ko.json"), "utf8")) as Json;
    const all = strings(copy);
    const templates = all.filter((text) => /\{\w+(?::[^}]+)?\}/u.test(text));
    expect(templates.length).toBeGreaterThan(0);
    // 자리마다 실제로 들어가는 값: 수(n), 천간(stem), 그 밖은 결과와 대상 이름
    const record = copy as { readonly [key: string]: Json };
    const names = ["results", "targets"].flatMap((field) => (Array.isArray(record[field]) ? (record[field] as readonly { readonly name?: Json }[]) : []).flatMap((entry) => (typeof entry.name === "string" ? [entry.name] : [])));
    expect(names.length).toBeGreaterThan(0);
    const valuesFor = (key: string): readonly string[] => (key === "n" ? ["3", "12", "100"] : key === "stem" ? [..."갑을병정무기경신임계"] : names);
    const mismatched = templates.flatMap((template) =>
      valuesFor([...template.matchAll(/\{(\w+)/gu)][0]?.[1] ?? "").flatMap((value) => {
        const keys = [...template.matchAll(/\{(\w+)/gu)].map((match) => match[1] ?? "");
        const filled = Object.fromEntries(keys.map((key) => [key, value]));
        const boundFirst = fillCopy(bindPhrases(template), Object.fromEntries(keys.map((key) => [key, bindPhrases(value)])));
        const boundAfter = bindPhrases(fillCopy(template, filled));
        const missed = unbindPhrases(boundFirst) !== unbindPhrases(boundAfter) || [...boundAfter].some((char, index) => char === NO_BREAK_SPACE && boundFirst[index] !== NO_BREAK_SPACE);
        return missed ? [`${template} ← ${value}`] : [];
      }),
    );
    expect(mismatched).toEqual([]);
  });
});
