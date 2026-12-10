import { useMemo, useState } from "react";
import {
  convertPuzzleResult,
  HowToPlayModal,
  Player,
} from "skyscrapers-player";
import { formatDate, tierName, type Daily, type DailyPuzzle } from "../daily";
import { WasmEngine } from "../engine/wasm-engine";
import { dayPath } from "../routes";
import { useDaily } from "../use-daily";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";

/** One daily Skyscrapers puzzle, at /skyscrapers/{date}/{tier}. */
export default function SkyscrapersDaily({
  date,
  tier,
}: {
  date: string;
  tier: string;
}) {
  const state = useDaily(date);
  const puzzle =
    state.status === "ok"
      ? state.daily.puzzles.find(
          (p) => p.genre === "skyscrapers" && p.tier === tier,
        )
      : undefined;

  if (state.status === "ok" && puzzle) {
    return <DailyPlayer daily={state.daily} puzzle={puzzle} />;
  }
  return (
    <main className="mx-auto max-w-md px-5 pt-10">
      {state.status === "loading" && <p>Loading the puzzle…</p>}
      {state.status === "ok" && (
        <p>
          There is no {tierName(tier)} puzzle on {formatDate(date)}.{" "}
          <a href={dayPath(date)} className={LINK}>
            This day's puzzles
          </a>
        </p>
      )}
      {state.status === "not-published" && (
        <p>
          This puzzle isn't out yet.{" "}
          <a href="/skyscrapers" className={LINK}>
            Today's puzzles
          </a>
        </p>
      )}
      {state.status === "not-found" && (
        <p>There is no puzzle at this address.</p>
      )}
      {state.status === "error" && (
        <p>
          Couldn't load the puzzle ({state.message}). Try reloading the page.
        </p>
      )}
    </main>
  );
}

/** The player for a loaded daily puzzle, under a link back to its day. */
function DailyPlayer({ daily, puzzle }: { daily: Daily; puzzle: DailyPuzzle }) {
  // The engine only gives hints here: the puzzle comes from the API.
  const engine = useMemo(() => new WasmEngine(), []);
  const game = useMemo(
    () =>
      convertPuzzleResult({
        puzzle: puzzle.puzzle,
        solution: puzzle.solution,
        difficulty: puzzle.difficulty,
      }),
    [puzzle],
  );
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  return (
    <>
      {/* Lined up with the player's header, which has the same padding and
          width. */}
      <div className="flex flex-col items-center px-5 pt-5 sm:px-8">
        <nav className="w-full max-w-md text-sm">
          <a href={dayPath(daily.date)} className={LINK}>
            {formatDate(daily.date)}
          </a>{" "}
          · {tierName(puzzle.tier)}, {puzzle.n}×{puzzle.n}
        </nav>
      </div>
      <Player
        puzzle={game.puzzle}
        solution={game.solution}
        engine={engine}
        difficulty={game.difficulty}
        onShowHowToPlay={() => setShowHowToPlay(true)}
      />
      {showHowToPlay && (
        <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
      )}
    </>
  );
}
