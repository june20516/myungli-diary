import { describe, expect, test } from "vitest";
import { fontFaceCss, glyphText, type WebFont } from "../src/index.ts";

describe("glyphText", () => {
  test("겹치지 않게 코드 포인트 순서로 모음", () => {
    expect(glyphText(["ba", "ab", "가"])).toBe("ab가");
  });
});

describe("fontFaceCss", () => {
  test("글꼴마다 @font-face 하나, swap, woff2 경로", () => {
    const font: WebFont = { family: "Gowun Dodum", weight: 400, fileName: "ko-gowun-dodum-400-abc.woff2", data: new Uint8Array() };
    expect(fontFaceCss([font])).toBe(
      '@font-face{font-family:"Gowun Dodum";font-style:normal;font-weight:400;font-display:swap;src:url("/fonts/ko-gowun-dodum-400-abc.woff2") format("woff2")}',
    );
  });
});
