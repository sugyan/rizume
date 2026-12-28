import { useState } from "react";
import { PuzzleApp } from "../../players/skyscrapers";
import { skyscrapersFreePlayEngine } from "../engine/skyscrapers";
import { parseSkyscrapersSearch, skyscrapersSearch } from "../free-play-url";
import { usePlayerText } from "../i18n/language";
import SolvedStamp from "../SolvedStamp";
import { pushSearch, useFreePlayEntry } from "../use-free-play";

/**
 * Skyscrapers free play, at /skyscrapers/free: the player's `<PuzzleApp>` with
 * the WebAssembly engine. The current puzzle's parameters live in the URL's
 * query string.
 */
export default function SkyscrapersFreePlay() {
  const entry = useFreePlayEntry(parseSkyscrapersSearch);
  const [solved, setSolved] = useState(0);
  return (
    <>
      <PuzzleApp
        key={entry.key}
        engine={skyscrapersFreePlayEngine}
        {...usePlayerText("skyscrapers")}
        initialRequest={entry.request}
        onGenerated={(n, seed, difficulty) => {
          setSolved(0);
          pushSearch(skyscrapersSearch(n, seed, difficulty));
        }}
        onCleared={() => {
          setSolved(0);
          pushSearch("");
        }}
        celebrate={false}
        onComplete={() => setSolved(solved + 1)}
      />
      {solved > 0 && <SolvedStamp key={solved} />}
    </>
  );
}
