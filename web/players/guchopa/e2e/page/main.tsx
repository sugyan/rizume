// The page that the browser tests open: the form and the player as another page
// would have them, with the stylesheet of the package and the engine that the
// site runs. It has both games, of which the site shows one.
//
// The URL names the puzzle to begin with: `size` and `seed`, and where the test
// asks for them `hands`, `difficulty` and `style`.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import init, { generate, hint, info } from "guchopa-wasm";
import {
  PuzzleApp,
  wasmEngine,
  type Difficulty,
  type GenerateRequest,
  type Style,
} from "../..";
import "./page.css";

function requested(): GenerateRequest | null {
  const params = new URLSearchParams(location.search);
  const [size, seed] = [params.get("size"), params.get("seed")];
  if (size === null || seed === null) return null;
  const difficulty = params.get("difficulty") as Difficulty | null;
  const style = params.get("style") as Style | null;
  return {
    rules: { hands: params.get("hands") === "3" ? 3 : 2 },
    size: Number(size),
    seed,
    ...(difficulty && { difficulty }),
    ...(style && { style }),
  };
}

const engine = wasmEngine(async () => {
  await init();
  return { generate, hint, info };
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">guchopa</h1>
        <p className="app-tagline">Logic puzzles with rock, paper, scissors.</p>
      </header>
      <main>
        <PuzzleApp
          engine={engine}
          initialRequest={requested()}
          hintPlacement="beside"
        />
      </main>
    </div>
  </StrictMode>,
);
