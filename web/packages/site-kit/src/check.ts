// 빌드 산출물 HTML 공통 검사: 보이는 글의 D93, 같은 origin 링크(스타일의 url() 포함)가 dist 안에 있는지.
// 사이트마다 필요한 파일과 페이지별 규칙은 사이트의 check/dist.ts가 더합니다. Node 전용이라 별도 진입점입니다.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { NodeType, parse, type HTMLElement, type Node } from "node-html-parser";
import { findD93 } from "./d93.ts";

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

/** 모든 HTML 페이지의 D93과 깨진 같은 origin 링크. 페이지별 규칙을 더 보도록 페이지 목록도 돌려줍니다. */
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
  }
  return { problems, pages };
}
