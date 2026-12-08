// 첫 화면 글꼴(#1576): 페이지가 열릴 때 보이는 글자만 담은 작은 부분 집합입니다. 사이트 전체 글꼴(나머지 글자 몫)보다 뒤에 선언하고
// unicode-range로 그 글자만 맡게 해, preload한 작은 파일이 첫 화면 전에 오게 합니다. 숨은 화면과 스크립트가 채우는 글은 사이트 전체 글꼴이 맡습니다.
// 페이지는 그릴 때 파일 이름과 CSS만 정하고(fileName은 원본과 글자로 정해짐), 파일은 빌드가 끝난 뒤 writeFirstScreenFonts가 HTML을 읽어 만듭니다.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { NodeType, parse, type HTMLElement, type Node } from "node-html-parser";
import subsetFont from "subset-font";
import { familySlug } from "./fallback.ts";
import { ensureFonts } from "./source.ts";
import { FONT_URL_DIR, glyphText, type FontRef, type WebFace, type WebFont } from "./subset.ts";

/** 열 때 그리지 않는 글: 스크립트, 스타일, template, noscript(JS를 끈 사용자는 사이트 전체 글꼴로 봄). */
const UNRENDERED_TAGS = new Set(["script", "style", "template", "noscript"]);
/** 줄 바꿈, 탭 같은 공백은 그리지 않으므로 글자에 넣지 않습니다(띄어쓰기 U+0020은 넣음). */
const COLLAPSED_WHITESPACE = /[\t\n\r\f]/g;

/**
 * 페이지가 열릴 때 보이는 글자(코드 포인트 순서): 텍스트 노드, 입력 칸 placeholder, textAttributes 속성 값(스크립트가 첫 화면에 채우는 문구 틀 등).
 * hidden 속성 요소와 UNRENDERED_TAGS 안은 뺍니다.
 */
export function openingText(root: HTMLElement, textAttributes: readonly string[] = []): string {
  const attributes = ["placeholder", ...textAttributes];
  const texts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === NodeType.TEXT_NODE) {
      texts.push(node.text.replace(COLLAPSED_WHITESPACE, ""));
      return;
    }
    if (node.nodeType !== NodeType.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    if (UNRENDERED_TAGS.has(element.rawTagName?.toLowerCase() ?? "") || element.hasAttribute("hidden")) return;
    for (const name of attributes) {
      const value = element.getAttribute(name);
      if (value !== undefined) texts.push(value);
    }
    for (const child of element.childNodes) walk(child);
  };
  walk(root);
  return glyphText(texts);
}

/** 글자들의 unicode-range 값. 이어지는 코드 포인트는 범위로 묶습니다. */
export function unicodeRange(text: string): string {
  const points = [...new Set([...text].map((char) => char.codePointAt(0) ?? 0))].sort((a, b) => a - b);
  const ranges: string[] = [];
  for (let start = 0; start < points.length; ) {
    let end = start;
    while (end + 1 < points.length && points[end + 1] === (points[end] ?? 0) + 1) end += 1;
    const from = (points[start] ?? 0).toString(16).toUpperCase();
    const to = (points[end] ?? 0).toString(16).toUpperCase();
    ranges.push(start === end ? `U+${from}` : `U+${from}-${to}`);
    start = end + 1;
  }
  return ranges.join(",");
}

/** unicodeRange의 반대: 값이 덮는 글자(코드 포인트 순서). */
export function rangeText(range: string): string {
  const chars: string[] = [];
  for (const part of range.split(",")) {
    const match = /^\s*U\+([0-9A-F]+)(?:-([0-9A-F]+))?\s*$/i.exec(part);
    if (match === null) throw new Error(`unicode-range를 읽지 못함: ${part}`);
    const from = Number.parseInt(match[1] ?? "", 16);
    const to = match[2] === undefined ? from : Number.parseInt(match[2], 16);
    for (let point = from; point <= to; point += 1) chars.push(String.fromCodePoint(point));
  }
  return chars.join("");
}

export interface FirstScreenFont {
  readonly family: string;
  readonly weight: number;
  /** FONT_URL_DIR 아래 주소. */
  readonly url: string;
  readonly unicodeRange: string;
}

function textHash(sha256: string, text: string): string {
  return createHash("sha256").update(sha256).update("\0").update(text).digest("hex").slice(0, 12);
}

/**
 * refs 면마다 text 글자만 담을 첫 화면 글꼴. 파일 이름은 `<filePrefix>-<글꼴>-<굵기>-first-<해시>.woff2`로, 해시는 원본 sha256과 글자에서 나옵니다
 * (같은 글자의 페이지는 파일 하나를 함께 씀). 묶음에 없는 면을 가리키면 빌드를 멈춥니다.
 */
export function firstScreenFonts(fonts: readonly WebFont[], refs: readonly FontRef[], text: string, filePrefix: string): FirstScreenFont[] {
  if (text === "") return [];
  return refs.map((ref) => {
    const font = fonts.find((candidate) => candidate.family === ref.family && candidate.weight === ref.weight);
    if (font === undefined) throw new Error(`첫 화면 글꼴이 묶음에 없음: ${ref.family} ${ref.weight}`);
    const fileName = `${filePrefix}-${familySlug(font.family)}-${font.weight}-first-${textHash(font.source.sha256, text)}.woff2`;
    return { family: font.family, weight: font.weight, url: `${FONT_URL_DIR}${fileName}`, unicodeRange: unicodeRange(text) };
  });
}

/**
 * 첫 화면 글꼴 @font-face. 사이트 전체 글꼴 규칙보다 뒤에 두어야 그 글자에서 먼저 고릅니다. 작은 파일을 preload하므로 fallback으로 기다립니다
 * (100ms 안에 오면 처음부터 웹 글꼴로 그리고, 늦으면 크기를 맞춘 대체 글꼴로 그렸다가 3초 안에 바꿈).
 */
export function firstScreenFontCss(fonts: readonly FirstScreenFont[]): string {
  return fonts
    .map(
      (font) =>
        `@font-face{font-family:"${font.family}";font-style:normal;font-weight:${font.weight};font-display:fallback;src:url("${font.url}") format("woff2");unicode-range:${font.unicodeRange}}`,
    )
    .join("\n");
}

/** 페이지 <style> 안 첫 화면 글꼴 규칙(firstScreenFontCss가 쓴 모양). 빌드 뒤 파일 만들기와 검사가 읽습니다. */
export function firstScreenFontRules(root: HTMLElement): FirstScreenFont[] {
  const css = root.querySelectorAll("style").map((style: HTMLElement) => style.text).join("\n");
  return [...css.matchAll(/@font-face\{font-family:"([^"]+)";[^}]*font-weight:(\d+);[^}]*src:url\("([^"]+\.woff2)"\)[^}]*unicode-range:([^};]+)\}/g)].map((match) => ({
    family: match[1] ?? "",
    weight: Number(match[2]),
    url: match[3] ?? "",
    unicodeRange: match[4] ?? "",
  }));
}

/** 빌드가 끝난 dist의 HTML이 가리키는 첫 화면 글꼴 파일을 원본에서 잘라 씁니다. 만든 파일 수를 돌려줍니다. */
export async function writeFirstScreenFonts(distDir: string, htmlNames: readonly string[], faces: readonly WebFace[], loadSources: typeof ensureFonts = ensureFonts): Promise<number> {
  const wanted = new Map<string, FirstScreenFont>();
  for (const name of htmlNames) {
    for (const font of firstScreenFontRules(parse(readFileSync(join(distDir, name), "utf8")))) wanted.set(font.url, font);
  }
  if (wanted.size === 0) return 0;
  const sources = await loadSources(faces.map((face) => face.source));
  await Promise.all(
    [...wanted.values()].map(async (font) => {
      const face = faces.find((candidate) => candidate.family === font.family && candidate.weight === font.weight);
      const original = face === undefined ? undefined : sources.get(face.source.name);
      if (original === undefined) throw new Error(`첫 화면 글꼴 원본이 없음: ${font.family} ${font.weight}`);
      const path = join(distDir, font.url.replace(/^\//, ""));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, new Uint8Array(await subsetFont(original, rangeText(font.unicodeRange), { targetFormat: "woff2" })));
    }),
  );
  return wanted.size;
}

/**
 * 페이지 load 뒤 refs 면의 사이트 전체 글꼴을 받아 두는 inline script. 다음 화면(문항 등)의 글자가 처음 나올 때 대체 글꼴에서 바뀌지 않게 합니다.
 * 첫 화면 글꼴이 맡은 글자는 그대로라 화면은 바뀌지 않습니다.
 */
export function restFontsLoaderScript(refs: readonly FontRef[]): string {
  const wanted = JSON.stringify(refs.map((ref) => `${ref.family} ${ref.weight}`));
  return `addEventListener("load",()=>{const wanted=new Set(${wanted});for(const face of document.fonts)if(wanted.has(face.family.replace(/["']/g,"")+" "+face.weight))face.load().catch(()=>{})},{once:true})`;
}
