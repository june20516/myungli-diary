// 빌드 산출물 검사: 필요한 파일, 언어별 절대 주소 og:image, 보이는 글의 D93, 같은 origin 링크(스타일의 url() 포함), 언어 페이지의 화면 사진.
// 공통 HTML 검사(D93, 링크)는 @myungli/site-kit/check입니다.
import { join } from "node:path";
import { checkHtmlPages } from "@myungli/site-kit/check";
import { LANGS } from "../config/lang.ts";
import { localizedNotFoundFile } from "../config/not-found.ts";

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

export function checkDist(distDir: string, origin: string): string[] {
  const { problems, pages } = checkHtmlPages(distDir, origin, requiredFiles());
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
    }
  }
  return problems;
}
