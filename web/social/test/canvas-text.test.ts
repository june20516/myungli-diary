import { describe, expect, test } from "vitest";
import { balanceLines, clampLines, ellipsize, fitText } from "../src/scripts/canvas-text.ts";
import { displayUrl } from "../src/scripts/save-pair-image.ts";

/** 글자 하나가 size px인 잼(띄어쓰기도 한 글자). */
const measureAt = (text: string, size: number): number => [...text].length * size;
const measure10 = (text: string): number => measureAt(text, 10);

describe("canvas 글 맞춤(design v2.md 2절)", () => {
  test("한 줄 말줄임은 말줄임표까지 폭 안", () => {
    expect(ellipsize(measure10, "가나다", 30)).toBe("가나다");
    expect(ellipsize(measure10, "가나다라마", 30)).toBe("가나…");
  });

  test("줄 수를 넘으면 끝 줄 말줄임(말줄임표까지 폭 안)", () => {
    expect(clampLines(measure10, "가나 다라 마바 사아 자차", 50, 2)).toEqual(["가나 다라", "마바 사…"]);
    expect(clampLines(measure10, "가나 다라 마바 사아", 50, 2)).toEqual(["가나 다라", "마바 사아"]);
  });

  test("균형 꺾기는 같은 줄 수에서 줄 길이를 고르게", () => {
    // 욕심 꺾기는 ["가나 다라 마바", "사"]
    expect(balanceLines(measure10, "가나 다라 마바 사", 80)).toEqual(["가나 다라", "마바 사"]);
  });

  test("shrink: 한 줄에 들 때까지 1px씩 min까지 줄이고, 그래도 넘으면 min에서 말줄임", () => {
    expect(fitText(measureAt, "가나다", { width: 200, lines: 1, size: 52, min: 42 })).toEqual({ size: 52, lines: ["가나다"] });
    expect(fitText(measureAt, "가나다", { width: 140, lines: 1, size: 52, min: 42 })).toEqual({ size: 46, lines: ["가나다"] });
    expect(fitText(measureAt, "가나다라", { width: 160, lines: 1, size: 52, min: 42 })).toEqual({ size: 42, lines: ["가나…"] });
  });

  test("wrap-shrink: 줄 수 안에 들 때까지 줄이고, 그래도 넘으면 min에서 끝 줄 말줄임", () => {
    expect(fitText(measureAt, "가나 다라 마", { width: 132, lines: 2, size: 40, min: 32 })).toEqual({ size: 33, lines: ["가나", "다라 마"] });
    expect(fitText(measureAt, "가나 다라 마바", { width: 100, lines: 2, size: 40, min: 32 })).toEqual({ size: 32, lines: ["가나", "다라…"] });
  });

  test("wrap(min 없음): 크기를 줄이지 않고 끝 줄 말줄임", () => {
    expect(fitText(measureAt, "가나 다라 마바 사아 자차", { width: 50, lines: 2, size: 10, balance: true })).toEqual({ size: 10, lines: ["가나 다라", "마바 사…"] });
  });
});

describe("친구와 나 그림 주소", () => {
  test("https://와 끝 /를 뺌", () => {
    expect(displayUrl("https://social.myungli-diary.app/test/new-year-hobby-v2/")).toBe("social.myungli-diary.app/test/new-year-hobby-v2");
  });
});
