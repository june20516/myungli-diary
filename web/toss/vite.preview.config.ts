// staging 시험 주소(<social 주소>/toss/)의 빌드. 셀프 테스트 산출물 옆에 놓습니다. 토스에 올리는 묶음은 vite.config.ts입니다.
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { assertPreviewOrigin } from "./src/check/preview.ts";

assertPreviewOrigin(process.env.SOCIAL_ORIGIN);

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  root: path("preview"),
  base: "./",
  plugins: [react()],
  build: {
    outDir: path("../social/dist/toss"),
    emptyOutDir: true,
    rolldownOptions: { input: [path("preview/index.html"), path("preview/app/index.html")] },
  },
});
