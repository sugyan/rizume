import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4173";
const page = "--config players/guchopa/e2e/vite.config.ts";

/** The font configuration that gives the browser a font with wide letters. */
const WIDE_FONT = fileURLToPath(new URL("wide-font.conf", import.meta.url));

/** The browser tests of guchopa's player, on a page of its own in Chromium. */
export default defineConfig({
  testDir: ".",
  outputDir: "../../../dist-e2e/results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI
    ? [
        ["list"],
        ["html", { open: "never", outputFolder: "../../../dist-e2e/report" }],
      ]
    : [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: url,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", testIgnore: "wide-font.spec.ts" },
    {
      // The tests of the layout once more, in a font with wide letters: the
      // page asks for the font of the system, and a row or a line that just
      // fits in one font breaks in another. The other tests ask what the page
      // does, which no font changes. The variable reaches the browser on every
      // system, but only fontconfig on Linux reads it. One that is set already
      // stays.
      name: "chromium-wide-font",
      grep: /@layout/,
      use: {
        launchOptions: { env: { FONTCONFIG_FILE: WIDE_FONT, ...process.env } },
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
