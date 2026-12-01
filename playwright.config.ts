import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4317",
    channel: process.env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: process.env.TEST_PRODUCTION === "1"
      ? "npm start -- --hostname 127.0.0.1 -p 4317"
      : "npm run dev -- --hostname 127.0.0.1 -p 4317",
    url: "http://127.0.0.1:4317",
    reuseExistingServer: true,
  },
});
