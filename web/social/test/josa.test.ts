import { describe, expect, test } from "vitest";
import { fillCopy, slashLines } from "../src/text/josa.ts";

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
