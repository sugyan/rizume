import { useState } from "react";
import { PuzzleApp } from "../../players/zebra-loop";
import { zebraLoopFreePlayEngine } from "../engine/zebra-loop";
import { parseZebraLoopSearch, zebraLoopSearch } from "../free-play-url";
import { usePlayerText, useText } from "../i18n/language";
import SolvedStamp from "../SolvedStamp";
import { pushSearch, useFreePlayEntry } from "../use-free-play";

/**
 * Zebra Loop free play, at /zebra-loop/free: the player's `<PuzzleApp>` with
 * the WebAssembly engine. The current puzzle's parameters live in the URL's
 * query string.
 */
export default function ZebraLoopFreePlay() {
  const t = useText();
  const entry = useFreePlayEntry(parseZebraLoopSearch);
  const [solved, setSolved] = useState(0);
  return (
    <main className="mx-auto max-w-2xl px-5 pt-5 pb-10 sm:pt-8">
      <h1 className="mb-4 text-center text-2xl font-bold">
        {t.genres["zebra-loop"]}
      </h1>
      <PuzzleApp
        key={entry.key}
        engine={zebraLoopFreePlayEngine}
        {...usePlayerText("zebra-loop")}
        showTitle={false}
        initialRequest={entry.request}
        onGenerated={(n, seed, difficulty) => {
          setSolved(0);
          pushSearch(zebraLoopSearch(n, seed, difficulty));
        }}
        onCleared={() => {
          setSolved(0);
          pushSearch("");
        }}
        onComplete={() => setSolved(solved + 1)}
      />
      {solved > 0 && <SolvedStamp key={solved} />}
    </main>
  );
}
