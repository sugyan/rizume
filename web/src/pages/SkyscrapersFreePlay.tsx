import { useEffect, useMemo, useState } from "react";
import { PuzzleApp } from "skyscrapers-player";
import { WasmEngine } from "../engine/wasm-engine";
import { freePlaySearch, parseFreePlaySearch } from "../free-play-url";

/** Puts `search` in the address bar as a new history entry. */
function pushSearch(search: string) {
  const url = new URL(window.location.href);
  url.search = search;
  window.history.pushState({}, "", url);
}

/** The puzzle the address bar names, numbered so each visit is distinct. */
function readHistoryEntry(key: number) {
  return { key, request: parseFreePlaySearch(window.location.search) };
}

/**
 * Skyscrapers free play, at /skyscrapers/free: the shared `<PuzzleApp>` from
 * skyscrapers-player with the WebAssembly engine. The current puzzle's
 * parameters live in the URL's query string, so a reload or a shared link
 * brings the puzzle back.
 */
export default function SkyscrapersFreePlay() {
  const engine = useMemo(() => new WasmEngine(), []);

  // `PuzzleApp` reads `initialRequest` only on its first render. When Back or
  // Forward changes the URL, remount it with the puzzle the URL now names.
  const [entry, setEntry] = useState(() => readHistoryEntry(0));
  useEffect(() => {
    const onPopState = () => setEntry((prev) => readHistoryEntry(prev.key + 1));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return (
    <PuzzleApp
      key={entry.key}
      engine={engine}
      initialRequest={entry.request}
      onGenerated={(n, seed, difficulty) =>
        pushSearch(freePlaySearch(n, seed, difficulty))
      }
      onCleared={() => pushSearch("")}
    />
  );
}
