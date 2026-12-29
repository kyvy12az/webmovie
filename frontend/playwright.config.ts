import { defineConfig } from "@playwright/test";
export default defineConfig({
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3421",
    url: "http://127.0.0.1:3421",
  },
  outputDir: "test-results/production",
  expect: { timeout: 10000 },
  use: { actionTimeout: 10000, navigationTimeout: 20000 },
});
