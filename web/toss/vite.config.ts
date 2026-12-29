import { defineConfig, mergeConfig } from "vite";
import { LOCAL_APP_NAME } from "./src/app-name.ts";
import { sharedConfig } from "./vite.shared.ts";

export default defineConfig(async () => mergeConfig(await sharedConfig(), {
  define: { "import.meta.env.VITE_TOSS_APP_NAME": JSON.stringify(process.env.TOSS_APP_NAME ?? LOCAL_APP_NAME) },
  build: { target: ["es2022", "safari16", "chrome107"] },
}));
