// 빌드 산출물 검사: 필요한 파일, 언어별 절대 주소 og:image, 보이는 글의 D93, 같은 origin 링크(스타일의 url() 포함), 언어 페이지의 화면 사진,
// 출시 상태(출시 전에는 어느 HTML에도 스토어 주소가 없고, 출시 뒤에는 언어 페이지마다 상표 고지 줄).
// 공통 HTML 검사(D93, 링크)는 @myungli/site-kit/check입니다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checkHtmlPages, htmlFiles } from "@myungli/site-kit/check";
import { LANGS } from "../config/lang.ts";
import { localizedNotFoundFile } from "../config/not-found.ts";
import { SITE_SETTINGS, type SiteSettings } from "../config/site.ts";

function requiredFiles(): string[] {
  return [
    "index.html",
    "404.html",
    "app-ads.txt",
    "favicon.ico",
    "apple-touch-icon.png",
    "icon-192.png",
    ...LANGS.flatMap((lang) => [`${lang}/index.html`, `${lang}/og.png`, localizedNotFoundFile(lang)]),
  ];
}

/** 언어 페이지의 화면 사진 수(V137: 근거, 오늘, 달력). */
const SHOT_COUNT = 3;

/** 출시 전에는 스토어 주소를 어느 HTML에도 쓰지 않습니다(출시 전 공개 스토어 페이지는 "찾을 수 없음", #1543). */
function storeUrlsBeforeRelease(distDir: string, settings: SiteSettings): string[] {
  if (settings.release !== "soon") return [];
  const urls = [settings.stores.apple, settings.stores.google].filter((url) => url !== "");
  return htmlFiles(distDir).flatMap((name) => {
    const html = readFileSync(join(distDir, name), "utf8");
    return urls.filter((url) => html.includes(url)).map((url) => `출시 전인데 스토어 주소가 있음: ${name} (${url})`);
  });
}

export function checkDist(distDir: string, origin: string, settings: SiteSettings = SITE_SETTINGS): string[] {
  const { problems, pages } = checkHtmlPages(distDir, origin, requiredFiles());
  problems.push(...storeUrlsBeforeRelease(distDir, settings));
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
    }
  }
  return problems;
}
