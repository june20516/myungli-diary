// 빌드가 끝난 뒤 페이지들이 가리키는 첫 화면 글꼴 파일을 만듭니다(#1576, site-kit fonts/first-screen.ts).
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { writeFirstScreenFonts, type WebFace } from "@myungli/site-kit";
import { htmlFiles } from "@myungli/site-kit/check";

export function firstScreenFontsIntegration(faces: readonly WebFace[]): AstroIntegration {
  return {
    name: "first-screen-fonts",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const distDir = fileURLToPath(dir);
        const count = await writeFirstScreenFonts(distDir, htmlFiles(distDir), faces);
        logger.info(`첫 화면 글꼴 ${count}개를 만듦`);
      },
    },
  };
}
