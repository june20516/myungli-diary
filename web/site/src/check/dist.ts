// 빌드 산출물 검사: 필요한 파일, 언어별 절대 주소 og:image, 보이는 글의 D93, 같은 origin 링크(스타일의 url() 포함), 언어 페이지의 화면 사진,
// 출시 상태(출시 전에는 HTML, JS, JSON 어디에도 스토어 주소와 token이 없고, 출시 뒤에는 언어 페이지마다 상표 고지 줄), 앱 받기 /get(D150),
// 법적 문서와 지원 페이지(D162: 빈자리 표기, 문서 안 링크, 언어 링크),
// 언어 페이지의 첫 화면 글꼴 preload(#1576). 공통 HTML 검사(D93, 링크, preload 모양, 대체 글꼴)는 @myungli/site-kit/check입니다.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse, type HTMLElement } from "node-html-parser";
import { checkHtmlPages, fontPreloadLinks, visibleTexts, type HtmlPage } from "@myungli/site-kit/check";
import { LANGS } from "../config/lang.ts";
import { LEGAL_ENTRY_PATH, LEGAL_PAGES, legalPagePath } from "../config/legal.ts";
import { localizedNotFoundFile } from "../config/not-found.ts";
import { SITE_SETTINGS, type SiteSettings } from "../config/site.ts";
import { LANDING_PATH } from "../get/target.ts";

/** 앱 받기 한 주소(D150). 언어별 페이지가 아니고 sitemap도 없어 따로 등록할 곳은 이 검사뿐입니다. */
const GET_PAGE = join("get", "index.html");

/** 법적 문서와 지원의 언어 페이지. */
const LEGAL_LANGUAGE_FILES = LANGS.flatMap((lang) => LEGAL_PAGES.map((page) => join(legalPagePath(lang, page).slice(1), "index.html")));
/** 언어를 골라 보내는 언어 없는 주소. */
const LEGAL_ENTRY_FILES = LEGAL_PAGES.map((page) => join(LEGAL_ENTRY_PATH[page].slice(1), "index.html"));

function requiredFiles(): string[] {
  return [
    "index.html",
    "404.html",
    "app-ads.txt",
    "favicon.ico",
    "apple-touch-icon.png",
    "icon-192.png",
    GET_PAGE,
    ...LEGAL_LANGUAGE_FILES,
    ...LEGAL_ENTRY_FILES,
    ...LANGS.flatMap((lang) => [`${lang}/index.html`, `${lang}/og.png`, localizedNotFoundFile(lang)]),
  ];
}

/** 언어 페이지의 화면 사진 수(V137: 근거, 오늘, 달력). */
const SHOT_COUNT = 3;

/** 출시 전 검사에서 보는 산출물(페이지, 스크립트, 데이터). */
const RELEASE_SCANNED_EXTENSIONS = [".html", ".js", ".json"];

function scannedFiles(distDir: string): string[] {
  return readdirSync(distDir, { recursive: true, encoding: "utf8" })
    .filter((name) => RELEASE_SCANNED_EXTENSIONS.some((extension) => name.endsWith(extension)) && statSync(join(distDir, name)).isFile())
    .sort();
}

/**
 * 출시 전에는 스토어 주소와 App Store provider token을 어느 산출물(HTML, JS, JSON)에도 남기지 않습니다
 * (출시 전 공개 스토어 페이지는 "찾을 수 없음", #1543). /get은 출시 전 설정 JSON을 비워 둡니다.
 */
function storeValuesBeforeRelease(distDir: string, settings: SiteSettings): string[] {
  if (settings.release !== "soon") return [];
  const values = [settings.stores.apple, settings.stores.google, settings.appStoreProviderToken].filter((value) => value !== "");
  return scannedFiles(distDir).flatMap((name) => {
    const content = readFileSync(join(distDir, name), "utf8");
    return values.filter((value) => content.includes(value)).map((value) => `출시 전인데 스토어 값이 있음: ${name} (${value})`);
  });
}

/** /get: 검색 색인 막음, 스크립트가 꺼지면 랜딩으로, 보이는 글 없음, 갈 곳을 정할 설정 JSON. */
function checkGetPage({ name, root }: HtmlPage): string[] {
  const problems: string[] = [];
  if (root.querySelector("meta[name='robots']")?.getAttribute("content") !== "noindex") problems.push(`noindex가 없음: ${name}`);
  // node-html-parser는 noscript 안을 날것 글로 두어 다시 파싱합니다.
  const refresh = root
    .querySelectorAll("noscript")
    .map((noscript: HTMLElement) => parse(noscript.text).querySelector("meta[http-equiv='refresh']")?.getAttribute("content"))
    .find((content: string | undefined) => content !== undefined);
  if (refresh !== `0; url=${LANDING_PATH}`) problems.push(`스크립트가 꺼졌을 때 랜딩으로 가지 않음: ${name} (${refresh ?? "없음"})`);
  const body = root.querySelector("body");
  const bodyTexts = body === null ? [] : visibleTexts(body).filter((text) => text.trim() !== "");
  if (root.querySelector("title") !== null || bodyTexts.length > 0) problems.push(`보이는 글이 있음: ${name}`);
  if (root.querySelector("script#get-settings[type='application/json']") === null) problems.push(`설정 JSON이 없음: ${name}`);
  return problems;
}

/** 사업자 정보 빈자리 표기가 보이는 페이지는 내지 않습니다(D126 ②). */
function visiblePlaceholders({ name, root }: HtmlPage): string[] {
  return visibleTexts(root).some((text) => /\{\{|\}\}/.test(text)) ? [`빈자리 표기가 남아 있음: ${name}`] : [];
}

/** 법적 문서와 지원 페이지: 제목, 스크립트 없음, 문서 안 `#` 링크의 대상. */
function checkLegalPage({ name, root }: HtmlPage): string[] {
  const problems: string[] = [];
  if ((root.querySelector("main h1")?.text ?? "").trim() === "") problems.push(`제목이 없음: ${name}`);
  if (root.querySelector("script") !== null) problems.push(`스크립트가 있음: ${name}`);
  for (const link of root.querySelectorAll("a[href^='#']")) {
    const id = (link.getAttribute("href") ?? "").slice(1);
    if (root.getElementById(id) === null) problems.push(`문서 안 링크의 대상이 없음: ${name} (#${id})`);
  }
  return problems;
}

/** 언어 없는 주소: 스크립트가 꺼져 있을 때 보이는 세 언어 링크. */
function checkLegalEntry({ name, root }: HtmlPage): string[] {
  const links = root.querySelectorAll("main a[hreflang]");
  return links.length === LANGS.length ? [] : [`언어 링크가 ${LANGS.length}개 아님: ${name} (${links.length}개)`];
}

export function checkDist(distDir: string, origin: string, settings: SiteSettings = SITE_SETTINGS): string[] {
  const { problems, pages } = checkHtmlPages(distDir, origin, requiredFiles());
  problems.push(...storeValuesBeforeRelease(distDir, settings));
  const getPage = pages.find((page) => page.name === GET_PAGE);
  if (getPage !== undefined) problems.push(...checkGetPage(getPage));
  for (const page of pages) {
    problems.push(...visiblePlaceholders(page));
    if (LEGAL_LANGUAGE_FILES.includes(page.name)) problems.push(...checkLegalPage(page));
    if (LEGAL_ENTRY_FILES.includes(page.name)) problems.push(...checkLegalEntry(page));
  }
  for (const { name, root } of pages) {
    const lang = LANGS.find((candidate) => name === join(candidate, "index.html"));
    if (lang !== undefined) {
      const expected = `${origin}/${lang}/og.png`;
      const actual = root.querySelector("meta[property='og:image']")?.getAttribute("content");
      if (actual !== expected) problems.push(`og:image가 ${expected} 아님: ${name} (${actual ?? "없음"})`);
      const shots = root.querySelectorAll("img[data-scene]");
      if (shots.length !== SHOT_COUNT) problems.push(`화면 사진이 ${SHOT_COUNT}장 아님: ${name} (${shots.length}장)`);
      for (const shot of shots) {
        if ((shot.getAttribute("alt") ?? "").trim() === "") problems.push(`화면 사진 alt가 비어 있음: ${name} (${shot.getAttribute("data-scene") ?? ""})`);
      }
      const trademarks = root.querySelectorAll("[data-trademark]");
      if (settings.release === "live" && (trademarks.length !== 1 || (trademarks[0]?.text ?? "").trim() === "")) problems.push(`출시 뒤인데 상표 고지 줄이 하나가 아님: ${name}`);
      if (settings.release === "soon" && trademarks.length > 0) problems.push(`출시 전인데 상표 고지 줄이 있음: ${name}`);
      if (fontPreloadLinks(root).length === 0) problems.push(`첫 화면 글꼴 preload가 없음: ${name}`);
    }
  }
  return problems;
}
