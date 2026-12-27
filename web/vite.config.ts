import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

// Where `npx wrangler dev` listens. The dev server forwards the Worker's paths
// there, so the page and the API share one origin, as they do when deployed.
const WORKER_ORIGIN = "http://127.0.0.1:8787";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    // The engines: pre-bundling the wasm-pack output trips Vite's dependency
    // analyzer.
    // zebra-loop-player: it ships TypeScript source, which Vite compiles like
    // our own.
    exclude: [
      "skyscrapers-generator",
      "guchopa-wasm",
      "zebra-loop-wasm",
      "zebra-loop-player",
    ],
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
    server: {
      deps: {
        // Node can't import the player's TypeScript source on its own.
        inline: ["zebra-loop-player"],
      },
    },
  },
});
