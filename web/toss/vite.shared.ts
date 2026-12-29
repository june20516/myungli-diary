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

export async function sharedConfig(): Promise<UserConfig> {
  const fonts = await writeFonts();
  return {
    plugins: [react()],
    // design 원본은 복사하지 않고 그 자리에서 읽습니다.
    resolve: { alias: { "@design": design, "@examples": examples, "@writing": writing, "@fonts": fonts } },
    server: { fs: { allow: [fileURLToPath(new URL("..", import.meta.url)), design, examples, writing] } },
  };
}
