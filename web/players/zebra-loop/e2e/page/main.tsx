// The page that the browser tests open: free play as another page would have it,
// with the stylesheet of the package and the engine that the site runs.
//
// The URL names the puzzle to begin with: `n`, `seed` and `difficulty`. With
// `gives`, a puzzle of that difficulty comes instead, as from an engine that
// missed the one it was asked for, which the real one never does.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import init, { generate_puzzle, next_hint } from "zebra-loop-wasm";
import {
  PuzzleApp,
  wasmEngine,
  type Difficulty,
  type ZebraLoopEngine,
} from "../..";
import "./page.css";

const params = new URLSearchParams(location.search);
const [n, seed] = [params.get("n"), params.get("seed")];
const difficultyIn = (name: string) =>
  (params.get(name) ?? undefined) as Difficulty | undefined;
const gives = difficultyIn("gives");

const engine = wasmEngine(async () => {
  await init();
  return { generate_puzzle, next_hint };
});
const missing: ZebraLoopEngine = {
  ...engine,
  generatePuzzle: async (n, seed) => ({
    ...(await engine.generatePuzzle(n, seed, gives)),
    exact: false,
  }),
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main>
      <PuzzleApp
        engine={gives ? missing : engine}
        initialRequest={
          n && seed
            ? {
                n: Number(n),
                seed: BigInt(seed),
                difficulty: difficultyIn("difficulty"),
              }
            : undefined
        }
        storage={sessionStorage}
      />
    </main>
  </StrictMode>,
);
