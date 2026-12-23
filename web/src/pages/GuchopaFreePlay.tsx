import { PuzzleApp, type GenerateRequest } from "guchopa-player";
import { useGuchopaTheme } from "../appearance";
import { guchopaEngine } from "../engine/guchopa";
import { guchopaSearch, parseGuchopaSearch } from "../free-play-url";
import { useText } from "../i18n/language";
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
 * Guchopa free play, at /guchopa/free: `<PuzzleApp>` from guchopa-player with
 * the WebAssembly engine. The current puzzle's parameters live in the URL's
 * query string.
 */
export default function GuchopaFreePlay() {
  const t = useText();
  const theme = useGuchopaTheme();
  const entry = useFreePlayEntry(parseGuchopaSearch);
  return (
    <main className="mx-auto max-w-2xl px-5 pt-5 pb-10 sm:pt-8">
      <h1 className="mb-4 text-center text-2xl font-bold">
        {t.genres.guchopa}
      </h1>
      <PuzzleApp
        key={entry.key}
        engine={guchopaEngine}
        theme={theme}
        hintPlacement="beside"
        initialRequest={entry.request}
        onGenerated={showRequest}
        onCleared={() => pushSearch("")}
      />
    </main>
  );
}
