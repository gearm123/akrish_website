import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { env: { CRM_MODE: "mock", CRM_MOCK_DELAY_MS: "0" } },
  resolve: {
    // Outside Next.js the real package throws, so tests use its empty build.
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, ""),
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
});
