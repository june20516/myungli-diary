import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { measureSystemFaces } from "../scripts/measure-fallback-fonts.ts";
import { SYSTEM_FACES } from "../src/fonts/fallback-system.ts";
import {
  FALLBACK_SYSTEMS,
  FONTS,
  FONT_CACHE_DIR,
  SCRIPT_LANGS,
  ensureFonts,
  faceMetrics,
  fallbackFaceCss,
  fallbackFaces,
  fontStackCss,
  openFont,
  withFallbacks,
  type FontSource,
  type MeasuredFace,
  type SystemFace,
} from "../src/index.ts";

const FAMILIES = new Map([
  ["Gowun Dodum", ["Gowun Dodum Fallback Apple", "Gowun Dodum Fallback Noto"]],
  ["Pretendard", ["Pretendard Fallback Apple"]],
]);

describe("withFallbacks", () => {
  test("웹 글꼴 바로 뒤에 대체 글꼴을 끼우고 나머지는 그대로", () => {
    expect(withFallbacks('"Gowun Dodum", Pretendard, sans-serif', FAMILIES)).toBe(
      '"Gowun Dodum", "Gowun Dodum Fallback Apple", "Gowun Dodum Fallback Noto", Pretendard, "Pretendard Fallback Apple", sans-serif',
    );
  });

  test("웹 글꼴이 없는 목록은 그대로", () => {
    expect(withFallbacks('"Pretendard JP", sans-serif', FAMILIES)).toBe('"Pretendard JP", sans-serif');
  });
});

describe("fallbackFaces", () => {
  const systemFaces: SystemFace[] = [
    { system: "apple-sd-gothic-neo", weight: 400, localNames: ["Apple Regular", "Apple-Regular"], advance: { ko: 0.5 } },
    { system: "apple-sd-gothic-neo", weight: 700, localNames: ["Apple Bold"], advance: { ko: 0.56 } },
    { system: "noto-sans-cjk-kr", weight: 400, localNames: ["Noto"], advance: { ko: 0.7 } },
  ];
  const web = (weight: number): MeasuredFace => ({ family: "Web", weight, metrics: { ascent: 1, descent: 0.25, lineGap: 0.1, advance: { ko: 0.7 } } });

  test("size-adjust는 평균 폭의 비, 줄 메트릭 재정의는 웹 글꼴 값을 size-adjust로 나눔", () => {
    const [apple, noto] = fallbackFaces([web(400)], "ko", systemFaces);
    expect(apple).toMatchObject({ family: "Web Fallback Apple", weight: 400, localNames: ["Apple Regular", "Apple-Regular"] });
    expect(apple?.sizeAdjust).toBeCloseTo(140);
    expect(apple?.ascentOverride).toBeCloseTo(100 / 1.4);
    expect(apple?.descentOverride).toBeCloseTo(25 / 1.4);
    expect(apple?.lineGapOverride).toBeCloseTo(10 / 1.4);
    expect(noto?.sizeAdjust).toBeCloseTo(100);
  });

  test("시스템 글꼴은 가장 가까운 굵기(600은 700, 500은 400)", () => {
    expect(fallbackFaces([web(600)], "ko", systemFaces)[0]?.localNames).toEqual(["Apple Bold"]);
    expect(fallbackFaces([web(500)], "ko", systemFaces)[0]?.localNames).toEqual(["Apple Regular", "Apple-Regular"]);
  });

  test("CSS 규칙", () => {
    const [apple] = fallbackFaces([web(400)], "ko", systemFaces);
    expect(apple && fallbackFaceCss(apple)).toBe(
      '@font-face{font-family:"Web Fallback Apple";font-style:normal;font-weight:400;src:local("Apple Regular"),local("Apple-Regular");size-adjust:140%;ascent-override:71.43%;descent-override:17.86%;line-gap-override:7.14%}',
    );
  });

  test("표에 언어별 대체 글꼴의 그 언어 폭이 모두 있음", () => {
    for (const lang of SCRIPT_LANGS) {
      for (const { id } of FALLBACK_SYSTEMS[lang]) {
        expect(
          SYSTEM_FACES.some((face) => face.system === id && face.advance[lang] !== undefined),
          `${lang} ${id}`,
        ).toBe(true);
      }
    }
  });
});

describe("실제 글꼴의 보정 값(#1576)", () => {
  async function measured(family: string, weight: number, source: FontSource): Promise<MeasuredFace> {
    const data = (await ensureFonts([source])).get(source.name);
    if (data === undefined) throw new Error(source.name);
    return { family, weight, metrics: faceMetrics(openFont(data)) };
  }

  test("ko: Gowun Dodum, Pretendard 400, Gaegu 700을 Apple SD Gothic Neo와 Noto Sans CJK KR에 맞춤", async () => {
    const fonts = [await measured("Gowun Dodum", 400, FONTS.gowunDodum), await measured("Pretendard", 400, FONTS.regular), await measured("Gaegu", 700, FONTS.gaeguBold)];
    const values = Object.fromEntries(fallbackFaces(fonts, "ko").map((face) => [face.family, [face.sizeAdjust, face.ascentOverride, face.descentOverride, face.lineGapOverride].map((value) => Number(value.toFixed(2)))]));
    expect(values).toEqual({
      "Gowun Dodum Fallback Apple": [106.43, 108.99, 27.06, 0],
      "Gowun Dodum Fallback Noto": [102.1, 113.62, 28.21, 0],
      "Pretendard Fallback Apple": [99.56, 95.63, 24.23, 0],
      "Pretendard Fallback Noto": [95.51, 99.69, 25.25, 0],
      "Gaegu Fallback Apple": [102.29, 74.3, 23.46, 24.44],
      "Gaegu Fallback Noto": [97.92, 77.61, 24.51, 25.53],
    });
  }, 120_000);
});

describe("fontStackCss", () => {
  const fonts = (families: readonly string[]): MeasuredFace[] => families.map((family) => ({ family, weight: 400, metrics: { ascent: 1, descent: 0.25, lineGap: 0, advance: { ko: 0.7, en: 0.45, ja: 1 } } }));

  test("ko: 토큰 글꼴 목록을 tokens.css보다 구체적인 선택자로 덮고, 글꼴마다 --font-stack-*", () => {
    const css = fontStackCss(fonts(["Pretendard", "Gowun Dodum"]), "ko");
    expect(css.startsWith("html:root{")).toBe(true);
    expect(css).toContain(
      '--font-family-sentence:"Gowun Dodum", "Gowun Dodum Fallback Apple", "Gowun Dodum Fallback Noto", Pretendard, "Pretendard Fallback Apple", "Pretendard Fallback Noto", sans-serif',
    );
    expect(css).toContain('--font-stack-pretendard:"Pretendard", "Pretendard Fallback Apple", "Pretendard Fallback Noto"');
  });

  test("ja: :lang(ja) 토큰 값을 덮음", () => {
    const css = fontStackCss(fonts(["Pretendard JP", "Zen Maru Gothic"]), "ja");
    expect(css.startsWith("html:root:lang(ja){")).toBe(true);
    expect(css).toContain('--font-family-sentence:"Zen Maru Gothic", "Zen Maru Gothic Fallback Apple", "Zen Maru Gothic Fallback Noto", "Pretendard JP", "Pretendard JP Fallback Apple"');
  });

  test("en: Arial로 보정", () => {
    expect(fontStackCss(fonts(["Pretendard"]), "en")).toContain('--font-family-ui:Pretendard, "Pretendard Fallback Arial", sans-serif');
  });
});

// 시스템 글꼴 파일은 macOS에만 있어, 다른 기기(CI Linux)에서는 commit된 표를 믿습니다. Noto Sans CJK(약 58MB)는 받아 둔 기기에서만 다시 잽니다.
const canMeasure = process.platform === "darwin" && ["Regular", "Medium", "Bold"].every((weight) => existsSync(join(FONT_CACHE_DIR, `NotoSansCJK-${weight}.ttc`)));

describe.runIf(canMeasure)("시스템 글꼴 표", () => {
  test("commit된 표가 이 기기의 시스템 글꼴 파일과 같음", async () => {
    expect(await measureSystemFaces()).toEqual(SYSTEM_FACES);
  }, 120_000);
});
