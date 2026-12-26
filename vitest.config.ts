import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    // The *.integration.test.ts files share one database and clean it.
    fileParallelism: !process.env.TEST_DATABASE_URL,
    coverage: {
      exclude: ["src/generated/**"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
