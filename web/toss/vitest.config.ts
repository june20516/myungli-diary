import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@design": fileURLToPath(new URL("../../docs/identity/design", import.meta.url)),
      "@examples": fileURLToPath(new URL("../../server/api/examples", import.meta.url)),
      "@writing": fileURLToPath(new URL("../../docs/identity/writing", import.meta.url)),
    },
  },
  test: { name: "toss", include: ["test/**/*.test.{ts,tsx}"] },
});
