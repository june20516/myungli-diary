// 빌드 산출물 HTML 공통 검사: 보이는 글의 D93, 같은 origin 링크(스타일의 url() 포함)가 dist 안에 있는지, 글꼴 preload와 대체 글꼴, 첫 화면 글꼴 범위(#1576).
// 사이트마다 필요한 파일과 페이지별 규칙은 사이트의 check/dist.ts가 더합니다. Node 전용이라 별도 진입점입니다.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { NodeType, parse, type HTMLElement, type Node } from "node-html-parser";
import { findD93 } from "./d93.ts";
import { firstScreenFontRules, openingText, rangeText } from "./fonts/first-screen.ts";

/** 사람이 읽는 글이 들어가는 속성. */
const TEXT_ATTRIBUTES = ["title", "alt", "aria-label", "placeholder"];
/** 사용자에게 보이지 않는 글. noscript는 JS를 끈 사용자에게 보이므로 넣지 않습니다. */
const HIDDEN_TEXT_PARENTS = new Set(["script", "style"]);

export function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".html") && statSync(join(dir, name)).isFile())
    .sort();
}

/** 보이는 글: 텍스트 노드(스크립트, 스타일 밖), 글 속성, meta content. */
export function visibleTexts(root: HTMLElement): string[] {
  const texts: string[] = [];
  const walk = (node: Node, hidden: boolean) => {
    if (node.nodeType === NodeType.TEXT_NODE) {
      // 엔티티(&middot; 등)를 푼 글로 봅니다.
      if (!hidden) texts.push(node.text);
      return;
    }
    if (node.nodeType !== NodeType.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    const tag = element.rawTagName?.toLowerCase() ?? "";
    for (const name of TEXT_ATTRIBUTES) {
      const value = element.getAttribute(name);
      if (value !== undefined) texts.push(value);
    }
    if (tag === "meta") {
      const content = element.getAttribute("content");
      if (content !== undefined) texts.push(content);
    }
    for (const child of element.childNodes) walk(child, hidden || HIDDEN_TEXT_PARENTS.has(tag));
  };
  walk(root, false);
  return texts;
}

/** <style> 안 url(...) 주소(@font-face 글꼴 파일). */
export function styleUrls(root: HTMLElement): string[] {
  return root.querySelectorAll("style").flatMap((style: HTMLElement) => [...style.text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((match) => match[1] ?? ""));
}

/** 같은 origin 주소면 dist 안 파일 경로, 아니면 undefined. */
export function localTarget(url: string, origin: string): string | undefined {
  let path: string;
  if (url.startsWith(`${origin}/`)) path = url.slice(origin.length);
  else if (url.startsWith("/") && !url.startsWith("//")) path = url;
  else return undefined;
  path = path.replace(/[?#].*$/, "");
  return path.endsWith("/") ? `${path.slice(1)}index.html` : path.slice(1);
}

/** 페이지가 가리키는 주소: href, src, og:image, srcset, 스타일 url(). */
export function pageUrls(root: HTMLElement): string[] {
  return [
    ...root.querySelectorAll("[href], [src], meta[property='og:image']").map((element: HTMLElement) => element.getAttribute("href") ?? element.getAttribute("src") ?? element.getAttribute("content") ?? ""),
    ...root.querySelectorAll("[srcset]").flatMap((element: HTMLElement) => (element.getAttribute("srcset") ?? "").split(",").map((candidate: string) => candidate.trim().split(/\s+/)[0] ?? "")),
    ...styleUrls(root),
  ];
}

export interface HtmlPage {
  /** dist 기준 경로. */
  readonly name: string;
  readonly root: HTMLElement;
}

/** <style> 안 @font-face의 글꼴 이름과 woff2 주소(웹 글꼴만, local() 대체 글꼴은 빼고). */
function webFontFaces(root: HTMLElement): { family: string; url: string }[] {
  const css = root.querySelectorAll("style").map((style: HTMLElement) => style.text).join("\n");
  return [...css.matchAll(/@font-face\{font-family:"([^"]+)";[^}]*src:url\("([^"]+\.woff2)"\)/g)].map((match) => ({ family: match[1] ?? "", url: match[2] ?? "" }));
}

/** 페이지의 글꼴 preload link. 첫 화면 글꼴을 preload해야 하는 페이지는 사이트 검사가 하나 이상인지 봅니다. */
export function fontPreloadLinks(root: HTMLElement): HTMLElement[] {
  return root.querySelectorAll("link[rel='preload']").filter((link: HTMLElement) => link.getAttribute("as") === "font");
}

/**
 * 글꼴 preload(#1576): 태그 모양(as=font, type=font/woff2, crossorigin), 가리키는 woff2가 dist에 있고 그 페이지 @font-face가 쓰는 파일인지
 * (쓰지 않는 preload는 대역만 씀), 스타일 파일 link보다 앞인지.
 */
export function fontPreloadProblems(distDir: string, { name, root }: HtmlPage): string[] {
  const problems: string[] = [];
  const faceUrls = new Set(webFontFaces(root).map((face) => face.url));
  const preloads = fontPreloadLinks(root);
  const links = root.querySelectorAll("head > link");
  const firstStylesheet = links.findIndex((link: HTMLElement) => link.getAttribute("rel") === "stylesheet");
  for (const link of preloads) {
    const href = link.getAttribute("href") ?? "";
    if (link.getAttribute("type") !== "font/woff2" || !link.hasAttribute("crossorigin")) problems.push(`글꼴 preload에 type="font/woff2"나 crossorigin이 없음: ${name} (${href})`);
    if (!href.endsWith(".woff2") || !existsSync(join(distDir, href.replace(/^\//, "")))) problems.push(`글꼴 preload가 있는 woff2를 가리키지 않음: ${name} (${href})`);
    if (!faceUrls.has(href)) problems.push(`글꼴 preload가 이 페이지 @font-face에 없는 파일: ${name} (${href})`);
    if (firstStylesheet !== -1 && links.indexOf(link) > firstStylesheet) problems.push(`글꼴 preload가 스타일 파일 link보다 뒤: ${name} (${href})`);
  }
  return problems;
}

/**
 * 대체 글꼴 크기 보정(#1576): 웹 글꼴마다 local() 대체 글꼴 @font-face가 있고, 페이지 스타일 파일이 쓰는 --font-stack-* 변수가 페이지 <style>에 있는지.
 */
export function fallbackFontProblems(distDir: string, { name, root }: HtmlPage): string[] {
  const problems: string[] = [];
  const inline = root.querySelectorAll("style").map((style: HTMLElement) => style.text).join("\n");
  for (const family of new Set(webFontFaces(root).map((face) => face.family))) {
    if (!inline.includes(`font-family:"${family} Fallback `)) problems.push(`대체 글꼴이 없음: ${name} (${family})`);
  }
  const stylesheets = root
    .querySelectorAll("link[rel='stylesheet']")
    .map((link: HTMLElement) => link.getAttribute("href") ?? "")
    .filter((href: string) => href.startsWith("/") && existsSync(join(distDir, href.slice(1))));
  const css = [inline, ...stylesheets.map((href: string) => readFileSync(join(distDir, href.slice(1)), "utf8"))].join("\n");
  for (const match of new Set([...css.matchAll(/var\(--font-stack-([a-z0-9-]+)\)/g)].map((found) => found[1] ?? ""))) {
    if (!inline.includes(`--font-stack-${match}:`)) problems.push(`글꼴 목록 변수가 정의되지 않음: ${name} (--font-stack-${match})`);
  }
  return problems;
}

/** 첫 화면 글꼴(#1576)마다 그 범위가 본문이 열릴 때 보이는 글자를 모두 덮는지(빠진 글자는 큰 사이트 전체 글꼴을 기다림). */
export function firstScreenFontProblems({ name, root }: HtmlPage): string[] {
  const body = root.querySelector("body");
  const shown = body === null ? "" : openingText(body);
  return firstScreenFontRules(root).flatMap((font) => {
    const covered = new Set(rangeText(font.unicodeRange));
    const missing = [...shown].filter((char) => !covered.has(char));
    return missing.length === 0 ? [] : [`첫 화면 글꼴이 보이는 글자를 덮지 않음: ${name} (${font.family} ${font.weight}: ${missing.join("")})`];
  });
}

/** 모든 HTML 페이지의 D93, 깨진 같은 origin 링크, 글꼴 preload 모양과 대체 글꼴, 첫 화면 글꼴 범위. 페이지별 규칙을 더 보도록 페이지 목록도 돌려줍니다. */
export function checkHtmlPages(distDir: string, origin: string, requiredFiles: readonly string[]): { problems: string[]; pages: HtmlPage[] } {
  const problems: string[] = [];
  for (const file of requiredFiles) {
    if (!existsSync(join(distDir, file))) problems.push(`파일 없음: ${file}`);
  }
  const pages = htmlFiles(distDir).map((name) => ({ name, root: parse(readFileSync(join(distDir, name), "utf8")) }));
  for (const { name, root } of pages) {
    for (const text of visibleTexts(root)) {
      for (const found of findD93(text)) problems.push(`D93 ${JSON.stringify(found.char)}: ${name} (${text.trim().slice(0, 60)})`);
    }
    for (const url of pageUrls(root)) {
      const target = localTarget(url, origin);
      if (target !== undefined && !existsSync(join(distDir, target))) problems.push(`깨진 링크: ${name} → ${url}`);
    }
    problems.push(...fontPreloadProblems(distDir, { name, root }), ...fallbackFontProblems(distDir, { name, root }), ...firstScreenFontProblems({ name, root }));
  }
  return { problems, pages };
}
