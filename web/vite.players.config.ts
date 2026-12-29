import { cpSync } from "node:fs";
import { basename } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Builds the players as the package `puzzle-players`, for pages outside the
// site (players/README.md). tsconfig.players.json adds the types.
const PLAYERS = ["skyscrapers", "guchopa", "zebra-loop"];
const OUT_DIR = "dist-players";

export default defineConfig({
  plugins: [
    tailwindcss(),
    {
      name: "package-files",
      closeBundle() {
        for (const file of [
          "players/package.json",
          "players/README.md",
          "../LICENSE",
          "public/third-party-notices.txt",
        ]) {
          cpSync(file, `${OUT_DIR}/${basename(file)}`);
        }
      },
    },
  ],
  publicDir: false,
  build: {
    outDir: OUT_DIR,
    lib: {
      entry: Object.fromEntries(
        PLAYERS.flatMap((player) => [
          [`${player}/index`, `players/${player}/index.ts`],
          [`${player}/styles`, `players/${player}/package.css`],
        ]),
      ),
      formats: ["es"],
    },
    cssCodeSplit: true,
    rolldownOptions: { external: [/^react(-dom)?(\/|$)/] },
    // The page that uses a player minifies it.
    minify: false,
  },
});
