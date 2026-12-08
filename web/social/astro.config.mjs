// social 셀프 테스트 사이트(D144). 정적 생성만 합니다(SSR 없음). origin은 빌드 환경 변수 SOCIAL_ORIGIN(배포 환경마다 다름)입니다.
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import { SOCIAL_FACES } from "./src/font-faces.ts";
import { firstScreenFontsIntegration } from "./src/integrations/first-screen-fonts.ts";

/** design 계약 파일(셀프 테스트 그림, 로고)을 복사하지 않고 그 자리에서 읽습니다. */
const DESIGN_DIR = fileURLToPath(new URL("../../docs/identity/design/", import.meta.url));

export default defineConfig({
  output: "static",
  site: process.env.SOCIAL_ORIGIN ?? "http://localhost:4322",
  trailingSlash: "always",
  build: { format: "directory" },
  // 첫 화면은 테스트 시작입니다(지금은 테스트가 하나).
  redirects: { "/": "/test/new-year-hobby/" },
  server: { port: 4322 },
  integrations: [firstScreenFontsIntegration(SOCIAL_FACES)],
  vite: {
    resolve: { alias: { "@design/": DESIGN_DIR } },
    server: { fs: { allow: [fileURLToPath(new URL("../..", import.meta.url))] } },
  },
});
