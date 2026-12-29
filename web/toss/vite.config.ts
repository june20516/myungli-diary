import { defineConfig, mergeConfig } from "vite";
import { sharedConfig } from "./vite.shared.ts";

export default defineConfig(async () => mergeConfig(await sharedConfig(), { build: { target: ["es2022", "safari16", "chrome107"] } }));
