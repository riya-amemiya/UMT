import { defineConfig, mergeConfig } from "vitest/config";

import baseConfig from "./vitest.config";

// StrykerJS sends the coverage collected so far back after every test file.
// With one shared worker that object keeps growing until the process is out of memory.
export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      isolate: true,
      setupFiles: ["./vitest.stryker.setup.ts"],
    },
  }),
);
