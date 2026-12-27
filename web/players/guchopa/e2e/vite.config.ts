import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

// Builds the page that the browser tests open.
export default defineConfig({
  root: fileURLToPath(new URL("page", import.meta.url)),
  plugins: [react()],
  build: { outDir: "../../../../dist-e2e/page", emptyOutDir: true },
});
