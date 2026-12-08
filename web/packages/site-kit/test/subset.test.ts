import { describe, expect, test } from "vitest";
import { FONTS, fontFaceCss, fontPreloadHrefs, glyphText, webFontCss, type WebFont } from "../src/index.ts";

describe("glyphText", () => {
  test("겹치지 않게 코드 포인트 순서로 모음", () => {
    expect(glyphText(["ba", "ab", "가"])).toBe("ab가");
  });
});

const METRICS = { ascent: 1, descent: 0.25, lineGap: 0, advance: { ko: 0.7, en: 0.45, ja: 1 } };
const GOWUN: WebFont = { family: "Gowun Dodum", weight: 400, fileName: "ko-gowun-dodum-400-abc.woff2", data: new Uint8Array(), source: FONTS.gowunDodum, metrics: METRICS };
const PRETENDARD: WebFont = { family: "Pretendard", weight: 600, fileName: "ko-pretendard-600-def.woff2", data: new Uint8Array(), source: FONTS.semiBold, metrics: METRICS };

describe("fontFaceCss", () => {
  test("글꼴마다 @font-face 하나, 고른 font-display, woff2 경로", () => {
    expect(fontFaceCss([GOWUN], "fallback")).toBe(
      '@font-face{font-family:"Gowun Dodum";font-style:normal;font-weight:400;font-display:fallback;src:url("/fonts/ko-gowun-dodum-400-abc.woff2") format("woff2")}',
    );
    expect(fontFaceCss([GOWUN], "swap")).toContain("font-display:swap;");
  });
});

describe("webFontCss", () => {
  test("웹 글꼴, 언어별 대체 글꼴, 글꼴 목록 변수를 함께 냄", () => {
    const css = webFontCss([GOWUN], "ko", "swap");
    expect(css).toContain('font-family:"Gowun Dodum";');
    expect(css).toContain('font-family:"Gowun Dodum Fallback Apple";');
    expect(css).toContain('font-family:"Gowun Dodum Fallback Noto";');
    expect(css).toContain('--font-stack-gowun-dodum:"Gowun Dodum", "Gowun Dodum Fallback Apple", "Gowun Dodum Fallback Noto"');
  });
});

describe("fontPreloadHrefs", () => {
  test("고른 면의 글꼴 주소를 고른 순서대로", () => {
    expect(fontPreloadHrefs([GOWUN, PRETENDARD], [{ family: "Pretendard", weight: 600 }, { family: "Gowun Dodum", weight: 400 }])).toEqual([
      "/fonts/ko-pretendard-600-def.woff2",
      "/fonts/ko-gowun-dodum-400-abc.woff2",
    ]);
  });

  test("묶음에 없는 면이면 빌드를 멈춤", () => {
    expect(() => fontPreloadHrefs([GOWUN], [{ family: "Gowun Dodum", weight: 700 }])).toThrow("preload할 글꼴이 묶음에 없음");
  });
});
