import { defineConfig } from "@playwright/test";
export default defineConfig({
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H localhost -p 3421",
    url: "http://localhost:3421/robots.txt",
  },
  outputDir: "test-results/production",
  expect: { timeout: 10000 },
  use: { actionTimeout: 10000, navigationTimeout: 20000 },
});
