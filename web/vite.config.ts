import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import { linkCardPages } from "./link-cards/plugin.ts";
import { SITE_ORIGIN } from "./src/routes.ts";

// Where `npx wrangler dev` listens. The dev server forwards the Worker's paths
// there, so the page and the API share one origin, as they do when deployed.
const WORKER_ORIGIN = "http://127.0.0.1:8787";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // A preview has an origin of its own (.github/workflows/preview.yml).
    linkCardPages(process.env.PUBLIC_URL ?? SITE_ORIGIN),
  ],
  optimizeDeps: {
    // The engines: pre-bundling the wasm-pack output trips Vite's dependency
    // analyzer.
    exclude: ["skyscrapers-generator", "guchopa-wasm", "zebra-loop-wasm"],
  },
  server: {
    // The paths `run_worker_first` in wrangler.toml sends to the Worker.
    // Keys starting with ^ are regular expressions.
    proxy: {
      "^/api/": WORKER_ORIGIN,
      "^/oauth/": WORKER_ORIGIN,
    },
  },
  test: {
    environment: "node",
    // The browser tests (*.spec.ts) run in Playwright.
    include: ["**/*.test.{ts,tsx}"],
  },
});
