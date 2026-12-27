import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";

// Builds the page that the browser tests open.
export default defineConfig({
  root: fileURLToPath(new URL("page", import.meta.url)),
  plugins: [react(), tailwindcss()],
  build: { outDir: "../../../../dist-e2e/page", emptyOutDir: true },
});
