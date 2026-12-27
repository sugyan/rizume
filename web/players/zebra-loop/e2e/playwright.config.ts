import { defineConfig } from "@playwright/test";

const url = "http://localhost:4173";
const page = "--config players/zebra-loop/e2e/vite.config.ts";

/** The browser tests of Zebra Loop's player, on a page of its own in Chromium. */
export default defineConfig({
  testDir: ".",
  outputDir: "../../../dist-e2e/results",
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI
    ? [
        ["list"],
        ["html", { open: "never", outputFolder: "../../../dist-e2e/report" }],
      ]
    : [["list"]],
  use: { baseURL: url, locale: "en-US", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 360, height: 640 },
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command: `npx vite build ${page} && npx vite preview ${page} --port 4173 --strictPort`,
    cwd: "../../..",
    url,
    reuseExistingServer: false,
  },
});
