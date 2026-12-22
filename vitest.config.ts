import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Ogni suite applica tutte le migrazioni in memoria: con più processi insieme servono più di 10 secondi.
    hookTimeout: 60_000,
  },
});
