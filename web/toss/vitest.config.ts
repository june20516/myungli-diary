import { defineConfig } from "vitest/config";

export default defineConfig({ test: { name: "toss", include: ["test/**/*.test.ts"] } });
