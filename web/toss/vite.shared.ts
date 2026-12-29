// 토스에 올리는 묶음과 시험 주소가 함께 쓰는 빌드 설정.
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import type { UserConfig } from "vite";
import { writeFonts } from "./src/fonts/build.ts";

/** server 계약의 견본 응답(시험 화면의 가짜 server가 씀) */
const examples = fileURLToPath(new URL("../../server/api/examples", import.meta.url));
/** writing이 만든 화면 문구 */
const writing = fileURLToPath(new URL("../../docs/identity/writing", import.meta.url));
const design = fileURLToPath(new URL("../../docs/identity/design", import.meta.url));

/** jsPDF가 HTML과 SVG를 그릴 때만 부르는 것. 쓰지 않아 설치하지 않습니다(pnpm-workspace.yaml). */
const UNUSED = Object.fromEntries(["canvg", "dompurify", "html2canvas"].map((name) => [name, fileURLToPath(new URL("./src/save/unused.ts", import.meta.url))]));

export async function sharedConfig(): Promise<UserConfig> {
  const fonts = await writeFonts();
  return {
    plugins: [react()],
    // design 원본은 복사하지 않고 그 자리에서 읽습니다.
    resolve: { alias: { "@design": design, "@examples": examples, "@writing": writing, "@fonts": fonts, ...UNUSED } },
    server: { fs: { allow: [fileURLToPath(new URL("..", import.meta.url)), design, examples, writing] } },
  };
}
