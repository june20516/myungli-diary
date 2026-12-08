import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse } from "node-html-parser";
import { afterEach, describe, expect, test } from "vitest";
import {
  FONTS,
  ensureFonts,
  firstScreenFontCss,
  firstScreenFontRules,
  firstScreenFonts,
  openFont,
  openingText,
  rangeText,
  restFontsLoaderScript,
  unicodeRange,
  writeFirstScreenFonts,
  type WebFace,
  type WebFont,
} from "../src/index.ts";

describe("openingText", () => {
  test("보이는 텍스트 노드와 placeholder만, 코드 포인트 순서로 겹치지 않게", () => {
    const root = parse(`<body><h1>나 가</h1><input placeholder="다"><p>가&amp;</p></body>`);
    expect(openingText(root)).toBe(" &가나다");
  });

  test("hidden 요소, 스크립트, 스타일, template, noscript 안 글과 줄 바꿈, 탭은 뺌", () => {
    const root = parse(
      `<body>\n\t<main>가</main><section hidden><p>나</p></section><script>다</script><style>.라{}</style><template>마</template><noscript>바</noscript></body>`,
    );
    expect(openingText(root)).toBe("가");
  });

  test("고른 속성 값도 넣음(스크립트가 채우는 문구 틀), 숨은 요소의 속성은 뺌", () => {
    const root = parse(`<body><p data-template="{n}명" data-other="라"></p><p hidden data-template="마"></p></body>`);
    expect(openingText(root, ["data-template"])).toBe("n{}명");
  });

  test("글이 없으면 빈 문자열", () => {
    expect(openingText(parse("<body><div hidden>가</div></body>"))).toBe("");
  });
});

describe("unicodeRange, rangeText", () => {
  test("이어지는 코드 포인트는 범위로 묶고 대문자 16진수로", () => {
    expect(unicodeRange("가각간 ab")).toBe("U+20,U+61-62,U+AC00-AC01,U+AC04");
  });

  test("서로 반대", () => {
    const text = " ,.?가각간갇나😀";
    expect(rangeText(unicodeRange(text))).toBe(text);
  });

  test("읽지 못하는 값은 멈춤", () => {
    expect(() => rangeText("U+XYZ")).toThrow("unicode-range를 읽지 못함");
  });
});

const METRICS = { ascent: 1, descent: 0.25, lineGap: 0, advance: { ko: 0.7, en: 0.45, ja: 1 } };
const GAEGU: WebFont = { family: "Gaegu", weight: 700, fileName: "social-gaegu-700-abc.woff2", data: new Uint8Array(), source: FONTS.gaeguBold, metrics: METRICS };
const GOWUN: WebFont = { family: "Gowun Dodum", weight: 400, fileName: "social-gowun-dodum-400-def.woff2", data: new Uint8Array(), source: FONTS.gowunDodum, metrics: METRICS };

describe("firstScreenFonts", () => {
  test("고른 면마다 글자 범위와 원본, 글자로 정해지는 파일 주소", () => {
    const [gaegu, gowun] = firstScreenFonts([GAEGU, GOWUN], [GAEGU, GOWUN], "가나", "social");
    expect(gaegu?.url).toMatch(/^\/fonts\/social-gaegu-700-first-[0-9a-f]{12}\.woff2$/);
    expect(gowun?.url).toMatch(/^\/fonts\/social-gowun-dodum-400-first-[0-9a-f]{12}\.woff2$/);
    expect(gaegu?.unicodeRange).toBe("U+AC00,U+B098");
    expect(firstScreenFonts([GAEGU], [GAEGU], "가나", "social")[0]?.url).toBe(gaegu?.url);
    expect(firstScreenFonts([GAEGU], [GAEGU], "가다", "social")[0]?.url).not.toBe(gaegu?.url);
  });

  test("글자가 없으면 없음, 묶음에 없는 면은 멈춤", () => {
    expect(firstScreenFonts([GAEGU], [GAEGU], "", "social")).toEqual([]);
    expect(() => firstScreenFonts([GAEGU], [GOWUN], "가", "social")).toThrow("첫 화면 글꼴이 묶음에 없음: Gowun Dodum 400");
  });
});

describe("firstScreenFontCss, firstScreenFontRules", () => {
  test("unicode-range와 fallback 규칙을 쓰고 다시 읽음, 사이트 전체 글꼴 규칙은 읽지 않음", () => {
    const fonts = firstScreenFonts([GAEGU, GOWUN], [GAEGU, GOWUN], "가 나", "social");
    const css = firstScreenFontCss(fonts);
    expect(css).toContain("font-display:fallback");
    expect(css).toContain('unicode-range:U+20,U+AC00,U+B098}');
    const whole = `@font-face{font-family:"Gaegu";font-style:normal;font-weight:700;font-display:swap;src:url("/fonts/social-gaegu-700-abc.woff2") format("woff2")}`;
    expect(firstScreenFontRules(parse(`<head><style>${whole}\n${css}</style></head>`))).toEqual(fonts);
  });
});

describe("writeFirstScreenFonts", () => {
  let dir = "";
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  test("HTML이 가리키는 첫 화면 글꼴을 그 글자만 담아 한 번씩 씀", async () => {
    dir = mkdtempSync(join(tmpdir(), "first-screen-"));
    const faces: WebFace[] = [{ family: "Gowun Dodum", weight: 400, source: FONTS.gowunDodum }];
    const [font] = firstScreenFonts([GOWUN], [GOWUN], "가나", "social");
    if (font === undefined) throw new Error("첫 화면 글꼴 없음");
    const html = `<html><head><style>${firstScreenFontCss([font])}</style></head><body>가나</body></html>`;
    mkdirSync(join(dir, "a"));
    writeFileSync(join(dir, "a/index.html"), html);
    writeFileSync(join(dir, "b.html"), html);
    writeFileSync(join(dir, "c.html"), "<html><body>글꼴 없음</body></html>");
    expect(await writeFirstScreenFonts(dir, ["a/index.html", "b.html", "c.html"], faces)).toBe(1);
    const written = openFont(readFileSync(join(dir, font.url.slice(1))));
    expect(written.hasGlyphForCodePoint(0xac00)).toBe(true);
    expect(written.hasGlyphForCodePoint(0xb098)).toBe(true);
    expect(written.hasGlyphForCodePoint(0xb2e4)).toBe(false);
    const original = (await ensureFonts([FONTS.gowunDodum])).get(FONTS.gowunDodum.name);
    expect(readFileSync(join(dir, font.url.slice(1))).length).toBeLessThan((original?.length ?? 0) / 10);
  });
});

describe("restFontsLoaderScript", () => {
  test("load 뒤 고른 면을 이름과 굵기로 찾아 받음", () => {
    const script = restFontsLoaderScript([GAEGU, GOWUN]);
    expect(script).toContain('addEventListener("load"');
    expect(script).toContain('["Gaegu 700","Gowun Dodum 400"]');
  });
});
