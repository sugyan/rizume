import { useCallback, useMemo, useState } from "react";
import {
  convertPuzzleResult,
  HowToPlayModal,
  Player,
  type PuzzleResult,
} from "skyscrapers-player";
import {
  formatDate,
  skyscrapersPuzzles,
  tierName,
  type Daily,
  type DailyPuzzle,
} from "../daily";
import { WasmEngine } from "../engine/wasm-engine";
import { dailyPath, dayPath } from "../routes";
import {
  formatDays,
  puzzleKey,
  streak,
  type Solve,
  type Solves,
} from "../streak";
import { useDaily } from "../use-daily";
import { useSolution } from "../use-solution";
import { recordSolve, useSolves } from "../use-solves";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const SOLVED = "text-green-700 dark:text-green-400";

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
  // The API doesn't send the solution, so the engine works it out.
  const solution = useSolution(puzzle?.puzzle);

  if (state.status === "ok" && puzzle && solution.status === "ok") {
    return (
      <DailyPlayer
        daily={state.daily}
        puzzle={puzzle}
        solution={solution.solution}
      />
    );
  }
  return (
    <main className="mx-auto max-w-md px-5 pt-10">
      {(state.status === "loading" ||
        (puzzle && solution.status === "solving")) && (
        <p>Loading the puzzle…</p>
      )}
      {puzzle && solution.status === "error" && (
        <p>
          Couldn't load the puzzle ({solution.message}). Try reloading the page.
        </p>
      )}
      {state.status === "ok" && !puzzle && (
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
function DailyPlayer({
  daily,
  puzzle,
  solution,
}: {
  daily: Daily;
  puzzle: DailyPuzzle;
  solution: PuzzleResult["solution"];
}) {
  // The engine only gives hints here: the puzzle comes from the API.
  const engine = useMemo(() => new WasmEngine(), []);
  const game = useMemo(
    () =>
      convertPuzzleResult({
        puzzle: puzzle.puzzle,
        solution,
        difficulty: puzzle.difficulty,
      }),
    [puzzle, solution],
  );
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const solves = useSolves();
  const key = puzzleKey(puzzle.genre, puzzle.tier);
  const solve = solves[daily.date]?.[key];
  // Whether the board was completed on this visit. A solve from an earlier
  // visit shows only as "Solved" beside the title, since the board starts
  // empty again.
  const [solvedHere, setSolvedHere] = useState(false);
  const handleComplete = useCallback(() => {
    const at = Date.now();
    recordSolve(daily.date, key, { at, onDate: at < daily.endsAt });
    setSolvedHere(true);
  }, [daily, key]);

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
          {solve && !solvedHere && <span className={SOLVED}> · ✓ Solved</span>}
        </nav>
        {solve && solvedHere && (
          <SolvedNote daily={daily} solve={solve} solves={solves} />
        )}
      </div>
      <Player
        puzzle={game.puzzle}
        solution={game.solution}
        engine={engine}
        difficulty={game.difficulty}
        onShowHowToPlay={() => setShowHowToPlay(true)}
        onComplete={handleComplete}
      />
      {showHowToPlay && (
        <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
      )}
    </>
  );
}

/**
 * What a solve on this visit did: the streak it keeps, or why it doesn't
 * count, and the day's next unsolved puzzle.
 */
function SolvedNote({
  daily,
  solve,
  solves,
}: {
  daily: Daily;
  /** The puzzle's stored solve, which is the first if it was solved before. */
  solve: Solve;
  solves: Solves;
}) {
  const next = skyscrapersPuzzles(daily).find(
    (p) => !solves[daily.date]?.[puzzleKey(p.genre, p.tier)],
  );
  return (
    <p
      role="status"
      className="mt-3 w-full max-w-md rounded-lg border border-green-600/40 bg-green-50 p-3 text-sm dark:border-green-400/40 dark:bg-green-950"
    >
      <span className={`font-semibold ${SOLVED}`}>Solved!</span>{" "}
      {solve.onDate
        ? `Your streak is ${formatDays(streak(solves, daily.date))}.`
        : "This puzzle's day is over, so it doesn't count toward your streak."}{" "}
      {next ? (
        <a href={dailyPath(daily.date, next.tier)} className={LINK}>
          Next: {tierName(next.tier)}
        </a>
      ) : solve.onDate ? (
        "That's all of today's puzzles."
      ) : (
        "That's all of this day's puzzles."
      )}
    </p>
  );
}
