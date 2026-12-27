import { PuzzleApp, type GenerateRequest } from "../../players/guchopa";
import { useState } from "react";
import { useGuchopaTheme } from "../appearance";
import { guchopaEngines } from "../engine/guchopa";
import { guchopaSearch, parseGuchopaSearch } from "../free-play-url";
import { GUCHOPA_RULES, type GuchopaGenre } from "../guchopa";
import { usePlayerText, useText } from "../i18n/language";
import SolvedStamp from "../SolvedStamp";
import { pushSearch, replaceSearch, useFreePlayEntry } from "../use-free-play";

/**
 * Shows in the address bar which puzzle is on the page. A puzzle that the
 * address bar asked for keeps its history entry: the app may have changed the
 * request to one that the engine offers.
 */
function showRequest(request: GenerateRequest) {
  const asked = parseGuchopaSearch(window.location.search) !== null;
  (asked ? replaceSearch : pushSearch)(guchopaSearch(request));
}

/**
 * Free play of one of guchopa's games, at /guchopa-2/free and /guchopa-3/free:
 * guchopa's `<PuzzleApp>` with the WebAssembly engine. The current puzzle's
 * parameters live in the URL's query string.
 */
export default function GuchopaFreePlay({ genre }: { genre: GuchopaGenre }) {
  const t = useText();
  const theme = useGuchopaTheme();
  const { key, request } = useFreePlayEntry(parseGuchopaSearch);
  const [solved, setSolved] = useState(0);
  return (
    <main className="mx-auto max-w-2xl px-5 pt-5 pb-10 sm:pt-8">
      <h1 className="mb-4 text-center text-2xl font-bold">{t.genres[genre]}</h1>
      <PuzzleApp
        key={key}
        engine={guchopaEngines[genre]}
        {...usePlayerText("guchopa")}
        theme={theme}
        hintPlacement="beside"
        initialRequest={request && { rules: GUCHOPA_RULES[genre], ...request }}
        onGenerated={(request) => {
          setSolved(0);
          showRequest(request);
        }}
        onCleared={() => {
          setSolved(0);
          pushSearch("");
        }}
        celebrate={false}
        completionBanner="show"
        onSolved={() => setSolved(solved + 1)}
      />
      {solved > 0 && <SolvedStamp key={solved} />}
    </main>
  );
}
