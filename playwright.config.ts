import { defineConfig, devices } from "@playwright/test";

/**
 * Runs against a site that is already up: `pnpm frontend`, or a production
 * build with `E2E_URL=http://localhost:3100`. Nothing reaches the backend's
 * inbox or the AI Twin's models: `e2e/site.ts` answers for both.
 */
const gpu = {
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
};

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 2,
  reporter: "list",
  use: { baseURL: process.env.E2E_URL ?? "http://localhost:3000" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: gpu } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions: gpu } },
    { name: "iphone", use: devices["iPhone 15"] },
  ],
});
