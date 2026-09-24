import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: "list",
  timeout: 30000,
  use: {
    baseURL: "http://localhost:5174",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          channel: "chrome",
        },
      },
    },
  ],
  webServer: [
    {
      command: "cd ../server && npm run dev",
      port: 3001,
      reuseExistingServer: true,
      timeout: 15000,
    },
    {
      command: "npm run dev",
      port: 5174,
      reuseExistingServer: true,
      timeout: 15000,
    },
  ],
});
