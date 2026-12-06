import { useMemo } from "react";
import { PuzzleApp } from "skyscrapers-player";
import "skyscrapers-player/styles.css";
import { WasmEngine } from "./engine/wasm-engine";
import { freePlaySearch, parseFreePlaySearch } from "./free-play-url";

/** Puts `search` in the address bar as a new history entry. */
function pushSearch(search: string) {
  const url = new URL(window.location.href);
  url.search = search;
  window.history.pushState({}, "", url);
}

/**
 * Skyscrapers free play: the shared `<PuzzleApp>` from skyscrapers-player
 * with the WebAssembly engine. The current puzzle's parameters live in the
 * URL's query string, so a reload or a shared link brings the puzzle back.
 */
export default function App() {
  const engine = useMemo(() => new WasmEngine(), []);
  // `PuzzleApp` reads only the first render's value.
  const initialRequest = useMemo(
    () => parseFreePlaySearch(window.location.search),
    [],
  );

  return (
    <PuzzleApp
      engine={engine}
      initialRequest={initialRequest}
      onGenerated={(n, seed, difficulty) =>
        pushSearch(freePlaySearch(n, seed, difficulty))
      }
      onCleared={() => pushSearch("")}
    />
  );
}
