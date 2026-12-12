import { describe, expect, test } from "vitest";
import { fillCopy, fillCopyParts, joinCopyParts, slashLines } from "../src/text/josa.ts";

describe("fillCopy", () => {
  test("받침에 따라 조사를 고름(ㄹ 받침은 으로가 로)", () => {
    expect(fillCopy("{a:으로} {b:으로} {c:으로} {d:도} {e:를}", { a: "건강", b: "성취", c: "서울", d: "여행", e: "마음" })).toBe("건강으로 성취로 서울로 여행도 마음을");
  });

  test("짝 표의 나머지 조사", () => {
    expect(fillCopy("{a:을} {b:를} {c:이} {d:가} {e:은} {f:는} {g:과} {h:와}", { a: "책", b: "나무", c: "책", d: "나무", e: "책", f: "나무", g: "책", h: "나무" })).toBe("책을 나무를 책이 나무가 책은 나무는 책과 나무와");
  });

  test("조사 없는 자리표시자와 숫자", () => {
    expect(fillCopy("{n}번째 {name}", { n: 3, name: "산" })).toBe("3번째 산");
  });

  test("한글이 아닌 끝 글자(숫자, 영문)는 받침 없음으로 처리", () => {
    expect(fillCopy("{a:을} {b:이} {c:으로} {d:은} {e:과}", { a: "2026", b: "Lv1", c: "ABC", d: "go", e: "3" })).toBe("2026를 Lv1가 ABC로 go는 3와");
  });

  test("없는 자리표시자는 throw", () => {
    expect(() => fillCopy("{a} {b}", { a: "가" })).toThrow("b");
    expect(() => fillCopy("{a:을}", {})).toThrow("a");
  });
});

describe("slashLines", () => {
  test("빗금으로 줄을 가름", () => {
    expect(slashLines("가/나")).toEqual(["가", "나"]);
    expect(slashLines("하나")).toEqual(["하나"]);
  });
});

describe("fillCopyParts", () => {
  test("값과 바로 뒤 조사를 조각으로 나누고, 이으면 fillCopy와 같음", () => {
    const template = "내 응답에서는 {answer:으로} 결정됐고, 사주에선 {luck:도} 함께 추천해요.";
    const values = { answer: "건강", luck: "재력" };
    const parts = fillCopyParts(template, values);
    expect(parts).toEqual([
      { kind: "text", text: "내 응답에서는 " },
      { kind: "value", key: "answer", value: "건강", josa: "으로" },
      { kind: "text", text: " 결정됐고, 사주에선 " },
      { kind: "value", key: "luck", value: "재력", josa: "도" },
      { kind: "text", text: " 함께 추천해요." },
    ]);
    expect(joinCopyParts(parts)).toBe(fillCopy(template, values));
  });

  test("조사 없는 자리와 틀 끝 자리, 받침 없는 값", () => {
    expect(fillCopyParts("{goal:으로}", { goal: "여행" })).toEqual([{ kind: "value", key: "goal", value: "여행", josa: "으로" }]);
    expect(fillCopyParts("{goal:으로}", { goal: "성취" })).toEqual([{ kind: "value", key: "goal", value: "성취", josa: "로" }]);
    expect(fillCopyParts("{n}명", { n: 3 })).toEqual([{ kind: "value", key: "n", value: "3", josa: "" }, { kind: "text", text: "명" }]);
    expect(() => fillCopyParts("{x}", {})).toThrow();
  });
});
