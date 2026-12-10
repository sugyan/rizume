import { useEffect } from "react";
import {
  formatCountdown,
  formatDate,
  skyscrapersPuzzles,
  tierName,
  type Daily,
} from "../daily";
import { dailyPath, dayPath } from "../routes";
import {
  formatDays,
  puzzleKey,
  solvedOnDate,
  streak,
  type Solves,
} from "../streak";
import { useDaily, useNow } from "../use-daily";
import { useSolves } from "../use-solves";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/**
 * A day's Skyscrapers puzzles, one per tier: today's at /skyscrapers, and any
 * day's at /skyscrapers/{date}.
 */
export default function SkyscrapersDay({ date }: { date: string | null }) {
  const state = useDaily(date);

  // /skyscrapers puts today's dated path in the address bar, so a link copied
  // from it stays on this day (docs/design.md, section 3).
  const loadedDate = state.status === "ok" ? state.daily.date : null;
  useEffect(() => {
    if (date === null && loadedDate !== null) {
      const { search, hash } = window.location;
      window.history.replaceState(
        null,
        "",
        dayPath(loadedDate) + search + hash,
      );
    }
  }, [date, loadedDate]);

  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">Skyscrapers</h1>
      {state.status === "loading" && (
        <p className="mt-6">Loading the puzzles…</p>
      )}
      {state.status === "ok" && <Day daily={state.daily} />}
      {state.status === "not-published" && (
        <p className="mt-6">
          This day's puzzles aren't out yet.{" "}
          <a href="/skyscrapers" className={LINK}>
            Today's puzzles
          </a>
        </p>
      )}
      {state.status === "not-found" && (
        <p className="mt-6">There are no puzzles at this address.</p>
      )}
      {state.status === "error" && (
        <p className="mt-6">
          Couldn't load the puzzles ({state.message}). Try reloading the page.
        </p>
      )}
      <p className={`mt-10 ${NOTE}`}>
        Want more?{" "}
        <a href="/skyscrapers/free" className={LINK}>
          Free play
        </a>{" "}
        has puzzles of any size, any time.
      </p>
    </main>
  );
}

/** The day's date, its puzzles, and when the next ones come out. */
function Day({ daily }: { daily: Daily }) {
  const now = useNow(30_000);
  // The API serves no future dates, so a date that hasn't ended is today.
  const isToday = now < daily.endsAt;
  const puzzles = skyscrapersPuzzles(daily);
  const solves = useSolves();
  return (
    <>
      <p className="mt-1 text-gray-600 dark:text-slate-400">
        {isToday && "Today, "}
        {formatDate(daily.date)}
      </p>
      {isToday && puzzles.length > 0 && (
        <Streak solves={solves} today={daily.date} />
      )}
      {puzzles.length === 0 ? (
        <p className="mt-6">
          {isToday
            ? "Today's puzzles aren't ready yet. Check back soon."
            : "There are no puzzles for this day."}
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {puzzles.map((puzzle) => (
            <li key={puzzle.tier}>
              <a
                href={dailyPath(daily.date, puzzle.tier)}
                className="flex items-baseline justify-between rounded-lg border border-gray-300 p-4 hover:bg-gray-100 dark:border-slate-600 dark:hover:bg-slate-800"
              >
                <span className="text-lg font-semibold">
                  {tierName(puzzle.tier)}
                  {solves[daily.date]?.[
                    puzzleKey(puzzle.genre, puzzle.tier)
                  ] && (
                    <span className={`ml-2 text-sm font-normal ${SOLVED}`}>
                      ✓ Solved
                    </span>
                  )}
                </span>
                <span className={NOTE}>
                  {puzzle.n}×{puzzle.n} ·{" "}
                  <span className="capitalize">{puzzle.difficulty}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className={`mt-6 ${NOTE}`}>
        {isToday ? (
          <>New puzzles in {formatCountdown(daily.endsAt - now)}.</>
        ) : (
          <>
            These are past puzzles.{" "}
            <a href="/skyscrapers" className={LINK}>
              Today's puzzles
            </a>
          </>
        )}
      </p>
    </>
  );
}

/** Today's streak, and what keeps it going. */
function Streak({ solves, today }: { solves: Solves; today: string }) {
  const days = streak(solves, today);
  if (days === 0) {
    return (
      <p className="mt-4">Solve one of today's puzzles to start a streak.</p>
    );
  }
  return (
    <p className="mt-4">
      <span className="font-semibold">Streak: {formatDays(days)}.</span>{" "}
      {solvedOnDate(solves, today)
        ? "Come back tomorrow to keep it going."
        : "Solve one of today's puzzles to keep it going."}
    </p>
  );
}
