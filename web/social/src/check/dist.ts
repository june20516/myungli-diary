// 빌드 산출물 검사: 필요한 파일, 결과 페이지마다 절대 주소 og:image와 그 PNG, 공통 HTML 검사(D93, 깨진 링크).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkHtmlPages } from "@myungli/site-kit/check";
import { testRoutes } from "../config/routes.ts";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
/** 시그니처와 IHDR 너비, 높이까지. */
const PNG_HEADER_LENGTH = 24;

/** 검사에 필요한 테스트 정보(registry의 일부). */
export interface DistTest {
  readonly id: string;
  readonly resultIds: readonly string[];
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

export function checkSocialDist(distDir: string, origin: string, tests: readonly DistTest[]): string[] {
  const { problems, pages } = checkHtmlPages(distDir, origin, requiredSocialFiles(tests));
  for (const test of tests) {
    const { resultPath, ogPath } = testRoutes(test.id);
    for (const id of test.resultIds) {
      const name = join(resultPath(id).slice(1), "index.html");
      const page = pages.find((candidate) => candidate.name === name);
      if (!page) continue;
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
