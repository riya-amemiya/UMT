import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("src", import.meta.url)),
      $: fileURLToPath(new URL("src/types", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "node",
    isolate: false,
    include: ["src/tests/**/*.test.ts"],
    coverage: {
      enabled: true,
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["**/{isBrowser,isNode,isNodeWebkit,isBun}.ts", "src/tests/**"],
      reportsDirectory: "./coverage",
      reporter: ["text", "json-summary", "lcov"],
    },
  },
});
