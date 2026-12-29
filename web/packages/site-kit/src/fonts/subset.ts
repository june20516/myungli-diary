// 웹 글꼴: 페이지 글자만 남긴 woff2와 @font-face CSS를 빌드 때 만듭니다(V137 "글자와 줄바꿈").
// 글꼴 이름은 토큰(tokens.css)의 font-family 이름과 같아야 합니다.
import { createHash } from "node:crypto";
import subsetFont from "subset-font";
import { fallbackFaceCss, fallbackFaces, familySlug, fontStackCss } from "./fallback.ts";
import { faceMetrics, openFont, type FaceMetrics, type ScriptLang } from "./metrics.ts";
import { ensureFonts, type FontSource } from "./source.ts";

export interface WebFace {
  readonly family: string;
  readonly weight: number;
  readonly source: FontSource;
}

/** 글꼴 파일이 놓이는 경로. 이름에 내용 해시가 있어 오래 캐시합니다(firebase.json). */
export const FONT_URL_DIR = "/fonts/";

export interface WebFont {
  readonly family: string;
  readonly weight: number;
  /** FONT_URL_DIR 아래 파일 이름. */
  readonly fileName: string;
  readonly data: Uint8Array<ArrayBuffer>;
  /** 잘라 낸 원본. 첫 화면 글꼴(first-screen.ts)이 같은 원본에서 다시 자릅니다. */
  readonly source: FontSource;
  /** 원본 글꼴의 줄 메트릭과 견본 글 폭. 대체 글꼴 크기 보정(fallback.ts)에 씁니다. */
  readonly metrics: FaceMetrics;
}

/** 글꼴 묶음의 면 하나를 가리킵니다(preload 대상 고르기). */
export interface FontRef {
  readonly family: string;
  readonly weight: number;
}

/** 글자 모음: 겹치지 않게, 코드 포인트 순서로. 공백은 빼지 않습니다. */
export function glyphText(texts: readonly string[]): string {
  const chars = new Set<string>();
  for (const text of texts) for (const char of text) chars.add(char);
  return [...chars].sort((a, b) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0)).join("");
}

function shortHash(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex").slice(0, 12);
}

/** 글꼴 묶음을 texts 글자만 남겨 만듭니다. 파일 이름은 `<filePrefix>-<글꼴>-<굵기>-<해시>.woff2`. */
export async function buildWebFonts(
  faces: readonly WebFace[],
  texts: readonly string[],
  filePrefix: string,
  loadSources: typeof ensureFonts = ensureFonts,
): Promise<WebFont[]> {
  const sources = await loadSources(faces.map((face) => face.source));
  const text = glyphText(texts);
  return Promise.all(
    faces.map(async (face) => {
      const original = sources.get(face.source.name);
      if (original === undefined) throw new Error(`글꼴 원본이 없음: ${face.source.name}`);
      const data = new Uint8Array(await subsetFont(original, text, { targetFormat: "woff2" }));
      const fileName = `${filePrefix}-${familySlug(face.family)}-${face.weight}-${shortHash(data)}.woff2`;
      return { family: face.family, weight: face.weight, fileName, data, source: face.source, metrics: faceMetrics(openFont(original)) };
    }),
  );
}

/** text 글자만 남긴 TTF. 이름 → 파일 내용. */
export async function buildTtfFonts(sources: Readonly<Record<string, FontSource>>, text: string): Promise<ReadonlyMap<string, Uint8Array>> {
  const originals = await ensureFonts(Object.values(sources));
  return new Map(await Promise.all(Object.entries(sources).map(async ([name, source]) => {
    const original = originals.get(source.name);
    if (original === undefined) throw new Error(`글꼴 원본이 없음: ${source.name}`);
    return [name, new Uint8Array(await subsetFont(original, text, { targetFormat: "truetype" }))] as const;
  })));
}

/**
 * 웹 글꼴을 기다리는 방식(#1576). 사이트가 글꼴 크기와 첫 방문 경로를 보고 고릅니다.
 * fallback: 100ms 동안 글자를 그리지 않고 기다려 preload한 글꼴이 그 안에 오면 처음부터 웹 글꼴로 그리고, 3초 안에 오지 않으면 그 문서에서는 대체 글꼴로 남습니다.
 * swap: 기다리지 않고 크기를 맞춘 대체 글꼴로 그렸다가 글꼴이 오면 언제든 바꿉니다(줄은 움직이지 않음).
 */
export type FontDisplay = "fallback" | "swap";

export function fontFaceCss(fonts: readonly WebFont[], display: FontDisplay): string {
  return fonts
    .map(
      (font) =>
        `@font-face{font-family:"${font.family}";font-style:normal;font-weight:${font.weight};font-display:${display};src:url("${FONT_URL_DIR}${font.fileName}") format("woff2")}`,
    )
    .join("\n");
}

/** 페이지 <style>에 넣는 글꼴 CSS 전체: 웹 글꼴, 크기를 맞춘 대체 글꼴, 대체 글꼴을 끼운 글꼴 목록 변수. lang은 글자 폭을 재는 문자 체계입니다. */
export function webFontCss(fonts: readonly WebFont[], lang: ScriptLang, display: FontDisplay): string {
  return [fontFaceCss(fonts, display), ...fallbackFaces(fonts, lang).map(fallbackFaceCss), fontStackCss(fonts, lang)].join("\n");
}

/** 첫 화면 글자가 쓰는 면의 글꼴 파일 주소(<link rel="preload">). 묶음에 없는 면을 가리키면 빌드를 멈춥니다. */
export function fontPreloadHrefs(fonts: readonly WebFont[], refs: readonly FontRef[]): string[] {
  return refs.map((ref) => {
    const font = fonts.find((candidate) => candidate.family === ref.family && candidate.weight === ref.weight);
    if (font === undefined) throw new Error(`preload할 글꼴이 묶음에 없음: ${ref.family} ${ref.weight}`);
    return `${FONT_URL_DIR}${font.fileName}`;
  });
}
