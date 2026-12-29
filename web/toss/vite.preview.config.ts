// staging 시험 주소(<social 주소>/toss/)의 빌드. 셀프 테스트 산출물 옆에 놓습니다. 토스에 올리는 묶음은 vite.config.ts입니다.
import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vite";
import { assertPreviewOrigin } from "./src/check/preview.ts";
import { sharedConfig } from "./vite.shared.ts";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig(async () => {
  assertPreviewOrigin(process.env.SOCIAL_ORIGIN);
  return mergeConfig(await sharedConfig(), {
    root: path("preview"),
    base: "./",
    build: {
      outDir: path("../social/dist/toss"),
      emptyOutDir: true,
      rolldownOptions: { input: [path("preview/index.html"), path("preview/app/index.html")] },
    },
  });
});
