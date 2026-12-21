import {
  formatCountdown,
  skyscrapersPuzzles,
  tierName,
  type Daily,
} from "../daily";
import { formatTime, playOf, type MyDay } from "../plays";
import { dailyPath } from "../routes";
import { useDaily, useNow } from "../use-daily";
import { useMyDay } from "../use-plays";
import { FlameIcon, GridIcon } from "./icons";

const NOTE = "text-sm text-gray-600 dark:text-slate-400";
/** One card per puzzle: a row on a phone, a column on a wider screen. */
const CARD =
  "group flex h-full items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition-colors hover:border-brand-400 sm:flex-col sm:items-stretch sm:gap-3 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-brand-400";

/**
 * Today's puzzles on the top page, with the visitor's times and streak, and
 * when the next ones come out. A later genre adds its puzzles here.
 */
export default function TodayPuzzles() {
  const state = useDaily(null);
  return (
    <section aria-labelledby="today">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="today" className="text-xl font-bold tracking-tight">
          Today's puzzles
        </h2>
        {state.status === "ok" && <NextPuzzles daily={state.daily} />}
      </div>
      {state.status === "loading" && <Placeholder />}
      {state.status === "ok" && <Puzzles daily={state.daily} />}
      {(state.status === "not-published" || state.status === "not-found") && (
        <p className="mt-4">
          Today's puzzles aren't ready yet. Check back soon.
        </p>
      )}
      {state.status === "error" && (
        <p className="mt-4">
          Couldn't load today's puzzles ({state.message}). Try reloading the
          page.
        </p>
      )}
    </section>
  );
}

/** The date, and how long until the next puzzles. */
function NextPuzzles({ daily }: { daily: Daily }) {
  const now = useNow(30_000);
  return (
    <p className={`${NOTE} tabular-nums`}>
      {daily.date}
      {now < daily.endsAt && (
        <> · New puzzles in {formatCountdown(daily.endsAt - now)}</>
      )}
    </p>
  );
}

/** The visitor's streak, then a card for each puzzle. */
function Puzzles({ daily }: { daily: Daily }) {
  const puzzles = skyscrapersPuzzles(daily);
  const myDay = useMyDay(daily.date);
  const plays = myDay.status === "ok" ? myDay.myDay.plays : [];
  if (puzzles.length === 0) {
    return (
      <p className="mt-4">Today's puzzles aren't ready yet. Check back soon.</p>
    );
  }
  return (
    <>
      {myDay.status === "ok" && <Streak myDay={myDay.myDay} />}
      {myDay.status === "error" && (
        <p className={`mt-2 ${NOTE}`}>
          Couldn't load your results ({myDay.message}).
        </p>
      )}
      {/* A later genre adds a heading and cards of its own. */}
      <h3 className="mt-5 text-sm font-semibold text-gray-500 dark:text-slate-400">
        Skyscrapers
      </h3>
      <ul className="mt-2 grid gap-3 sm:grid-cols-3">
        {puzzles.map((puzzle) => {
          const play = playOf(plays, puzzle.genre, puzzle.tier);
          return (
            <li key={puzzle.tier}>
              <a href={dailyPath(daily.date, puzzle.tier)} className={CARD}>
                <GridIcon
                  n={puzzle.n}
                  className="size-11 shrink-0 text-brand-600 dark:text-brand-300"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {tierName(puzzle.tier)}
                  </span>
                  <span className={`block ${NOTE}`}>
                    {puzzle.n}×{puzzle.n} ·{" "}
                    <span className="capitalize">{puzzle.difficulty}</span>
                  </span>
                </span>
                {play ? (
                  <span className="shrink-0 rounded-full bg-green-50 px-4 py-1.5 text-center text-sm font-semibold text-green-700 tabular-nums dark:bg-green-950 dark:text-green-400">
                    ✓ {formatTime(play.timeMs)}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-brand-700 px-4 py-1.5 text-center text-sm font-semibold text-white group-hover:bg-brand-800 dark:bg-brand-500 dark:group-hover:bg-brand-400">
                    Play
                  </span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Today's streak, and what keeps it going. `myDay` is today's. */
function Streak({ myDay }: { myDay: MyDay }) {
  if (myDay.streak === 0) {
    return (
      <p className="mt-2 text-gray-700 dark:text-slate-300">
        <FlameIcon className="mr-1 inline size-5 align-[-4px] text-gray-300 dark:text-slate-600" />
        Solve one of today's puzzles to start a streak.
      </p>
    );
  }
  const solvedToday = myDay.plays.some((play) => play.official);
  return (
    <p className="mt-2 text-gray-700 dark:text-slate-300">
      <FlameIcon className="mr-1 inline size-5 align-[-4px] text-seal-500" />
      <span className="font-semibold text-gray-900 dark:text-white">
        {myDay.streak}-day streak.
      </span>{" "}
      {solvedToday
        ? "Come back tomorrow to keep it going."
        : "Solve one of today's puzzles to keep it going."}
    </p>
  );
}

/** Empty cards in the puzzles' place while they load. */
function Placeholder() {
  return (
    <ul className="mt-12 grid gap-3 sm:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[4.75rem] animate-pulse rounded-xl bg-gray-100 sm:h-[9.5rem] dark:bg-slate-800"
        />
      ))}
    </ul>
  );
}
