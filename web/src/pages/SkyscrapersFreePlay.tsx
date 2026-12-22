import { useMemo } from "react";
import { PuzzleApp } from "skyscrapers-player";
import { WasmEngine } from "../engine/skyscrapers";
import { parseSkyscrapersSearch, skyscrapersSearch } from "../free-play-url";
import { pushSearch, useFreePlayEntry } from "../use-free-play";

/**
 * Skyscrapers free play, at /skyscrapers/free: the shared `<PuzzleApp>` from
 * skyscrapers-player with the WebAssembly engine. The current puzzle's
 * parameters live in the URL's query string.
 */
export default function SkyscrapersFreePlay() {
  const engine = useMemo(() => new WasmEngine(), []);
  const entry = useFreePlayEntry(parseSkyscrapersSearch);
  return (
    <PuzzleApp
      key={entry.key}
      engine={engine}
      initialRequest={entry.request}
      onGenerated={(n, seed, difficulty) =>
        pushSearch(skyscrapersSearch(n, seed, difficulty))
      }
      onCleared={() => pushSearch("")}
    />
  );
}
