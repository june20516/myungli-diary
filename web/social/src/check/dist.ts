// 빌드 산출물 검사: 필요한 파일, 결과 페이지마다 절대 주소 og:image와 그 PNG, 내 결과 전용 글 없음, 테스트 시작과 결과 페이지의 첫 화면 글꼴 preload(#1576),
// 공통 HTML 검사(D93, 깨진 링크, preload 모양, 대체 글꼴).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { firstScreenFontRules } from "@myungli/site-kit";
import { checkHtmlPages, fontPreloadLinks, visibleTexts, type HtmlPage } from "@myungli/site-kit/check";
import { testRoutes } from "../config/routes.ts";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
/** 시그니처와 IHDR 너비, 높이까지. */
const PNG_HEADER_LENGTH = 24;

/** 검사에 필요한 테스트 정보(registry의 일부). */
export interface DistTest {
  readonly id: string;
  readonly resultIds: readonly string[];
  /**
   * 응답이나 생년월일에서 나오는 내 결과 전용 글(메모 3절). 결과 페이지의 정적 HTML 보이는 글에 있으면 안 됩니다
   * (공유 링크로 연 남의 결과에 섞이지 않게). 브라우저 데이터(script JSON)는 보이는 글이 아니라 괜찮습니다.
   */
  readonly privateTexts?: readonly string[];
}

export function requiredSocialFiles(tests: readonly DistTest[]): string[] {
  return [
    "index.html",
    "404.html",
    "robots.txt",
    "favicon.ico",
    "apple-touch-icon.png",
    "icon-192.png",
    ...tests.flatMap((test) => {
      const routes = testRoutes(test.id);
      return [`${routes.testPath.slice(1)}index.html`, ...test.resultIds.flatMap((id) => [`${routes.resultPath(id).slice(1)}index.html`, routes.ogPath(id).slice(1)])];
    }),
  ];
}

/** 테스트 시작과 결과 페이지: 글꼴 preload가 하나 이상이고 모두 첫 화면 글꼴(페이지 글자만 담은 작은 파일)을 가리키는지(#1576). */
function firstScreenPreloadProblems(page: HtmlPage | undefined): string[] {
  if (page === undefined) return [];
  const preloads = fontPreloadLinks(page.root).map((link) => link.getAttribute("href") ?? "");
  if (preloads.length === 0) return [`첫 화면 글꼴 preload가 없음: ${page.name}`];
  const firstUrls = new Set(firstScreenFontRules(page.root).map((font) => font.url));
  return preloads.filter((href) => !firstUrls.has(href)).map((href) => `글꼴 preload가 첫 화면 글꼴이 아님: ${page.name} (${href})`);
}

/** 검사 선택. prod면 작업용 문장 검토 도구(`/review/`, AQ2 E12)와 토스판 시험 화면(`/toss/`, AQ8 E1)이 빌드에 없어야 합니다. */
export interface DistCheckOptions {
  readonly prod: boolean;
}

export function checkSocialDist(distDir: string, origin: string, tests: readonly DistTest[], options: DistCheckOptions = { prod: false }): string[] {
  const { problems, pages } = checkHtmlPages(distDir, origin, requiredSocialFiles(tests));
  if (options.prod && existsSync(join(distDir, "review"))) problems.push("prod 빌드에 문장 검토 도구가 있음: review/");
  if (options.prod && existsSync(join(distDir, "toss"))) problems.push("prod 빌드에 토스판 시험 화면이 있음: toss/");
  for (const test of tests) {
    const { testPath, resultPath, ogPath } = testRoutes(test.id);
    problems.push(...firstScreenPreloadProblems(pages.find((candidate) => candidate.name === join(testPath.slice(1), "index.html"))));
    for (const id of test.resultIds) {
      const name = join(resultPath(id).slice(1), "index.html");
      const page = pages.find((candidate) => candidate.name === name);
      if (!page) continue;
      problems.push(...firstScreenPreloadProblems(page));
      const shown = visibleTexts(page.root).join("\n");
      for (const text of test.privateTexts ?? []) {
        if (shown.includes(text)) problems.push(`내 결과 전용 글이 정적 HTML에 있음: ${name} (${text})`);
      }
      const expected = `${origin}${ogPath(id)}`;
      const actual = page.root.querySelector("meta[property='og:image']")?.getAttribute("content");
      if (actual !== expected) problems.push(`og:image가 ${expected} 아님: ${name} (${actual ?? "없음"})`);
      const pngPath = join(distDir, ogPath(id).slice(1));
      if (!existsSync(pngPath)) continue; // 필요한 파일 검사가 알립니다.
      const png = readFileSync(pngPath);
      if (png.length < PNG_HEADER_LENGTH || !PNG_SIGNATURE.every((byte, index) => png[index] === byte)) problems.push(`PNG가 아님: ${ogPath(id)}`);
      else if (png.readUInt32BE(16) !== 1200 || png.readUInt32BE(20) !== 630) problems.push(`OG 크기가 1200x630 아님: ${ogPath(id)}`);
    }
  }
  return problems;
}
