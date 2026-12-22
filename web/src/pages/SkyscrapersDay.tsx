import { useEffect } from "react";
import {
  difficultyName,
  formatCountdown,
  skyscrapersPuzzles,
  tierName,
  type Daily,
} from "../daily";
import { useText } from "../i18n/language";
import { formatTime, playOf, type MyDay } from "../plays";
import { archivePath, dailyPath, dayPath } from "../routes";
import { useDaily, useNow } from "../use-daily";
import { useMyDay } from "../use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/**
 * A day's Skyscrapers puzzles, one per tier: today's at /skyscrapers, and any
 * day's at /skyscrapers/{date}.
 */
export default function SkyscrapersDay({ date }: { date: string | null }) {
  const t = useText();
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
      <h1 className="text-3xl font-bold">{t.genres.skyscrapers}</h1>
      {state.status === "loading" && (
        <p className="mt-6">{t.common.loadingPuzzles}</p>
      )}
      {state.status === "ok" && <Day daily={state.daily} />}
      {state.status === "not-published" && (
        <p className="mt-6">
          {t.day.notOut}{" "}
          <a href="/skyscrapers" className={LINK}>
            {t.common.todaysPuzzles}
          </a>
        </p>
      )}
      {state.status === "not-found" && <p className="mt-6">{t.day.notFound}</p>}
      {state.status === "error" && (
        <p className="mt-6">{t.common.puzzlesError(state.message)}</p>
      )}
      <p className={`mt-10 ${NOTE}`}>
        {t.day.more(
          <a href="/skyscrapers/free" className={LINK}>
            {t.common.freePlay}
          </a>,
        )}
      </p>
    </main>
  );
}

/**
 * The day's date, its puzzles with the visitor's times, when the next ones
 * come out, and links to other days.
 */
function Day({ daily }: { daily: Daily }) {
  const t = useText();
  const now = useNow(30_000);
  // The API serves no future dates, so a date that hasn't ended is today.
  const isToday = now < daily.endsAt;
  const puzzles = skyscrapersPuzzles(daily);
  const myDay = useMyDay(daily.date);
  const plays = myDay.status === "ok" ? myDay.myDay.plays : [];
  return (
    <>
      <p className="mt-1 text-gray-600 dark:text-slate-400">
        {isToday ? t.day.today(daily.date) : daily.date}
      </p>
      {isToday && puzzles.length > 0 && myDay.status === "ok" && (
        <Streak myDay={myDay.myDay} />
      )}
      {myDay.status === "error" && (
        <p className={`mt-4 ${NOTE}`}>{t.common.resultsError(myDay.message)}</p>
      )}
      {puzzles.length === 0 ? (
        <p className="mt-6">{isToday ? t.common.notReady : t.day.none}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {puzzles.map((puzzle) => {
            const play = playOf(plays, puzzle.genre, puzzle.tier);
            return (
              <li key={puzzle.tier}>
                <a
                  href={dailyPath(daily.date, puzzle.tier)}
                  className="flex items-baseline justify-between rounded-lg border border-gray-300 p-4 hover:bg-gray-100 dark:border-slate-600 dark:hover:bg-slate-800"
                >
                  <span className="text-lg font-semibold">
                    {tierName(puzzle.tier, t)}
                    {play && (
                      <span className={`ml-2 text-sm font-normal ${SOLVED}`}>
                        ✓ {formatTime(play.timeMs)}
                      </span>
                    )}
                  </span>
                  <span className={NOTE}>
                    {puzzle.n}×{puzzle.n} ·{" "}
                    {difficultyName(puzzle.difficulty, t)}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <p className={`mt-6 ${NOTE}`}>
        {isToday ? (
          t.day.newPuzzles(formatCountdown(daily.endsAt - now, t))
        ) : (
          <>
            {t.day.past}{" "}
            <a href="/skyscrapers" className={LINK}>
              {t.common.todaysPuzzles}
            </a>
          </>
        )}
      </p>
      <OtherDays previous={daily.previous} next={daily.next} />
    </>
  );
}

/** Links to the nearest days with puzzles, and to the archive between them. */
function OtherDays({
  previous,
  next,
}: {
  previous: string | null;
  next: string | null;
}) {
  const t = useText();
  return (
    <nav
      aria-label={t.day.otherDays}
      className="mt-6 grid grid-cols-[1fr_auto_1fr] gap-1 text-sm whitespace-nowrap"
    >
      <span>
        {previous && (
          <a href={dayPath(previous)} className={LINK}>
            ← {previous}
          </a>
        )}
      </span>
      <a href={archivePath()} className={LINK}>
        {t.common.pastPuzzles}
      </a>
      <span className="text-right">
        {next && (
          <a href={dayPath(next)} className={LINK}>
            {next} →
          </a>
        )}
      </span>
    </nav>
  );
}

/** Today's streak, and what keeps it going. `myDay` is today's. */
function Streak({ myDay }: { myDay: MyDay }) {
  const t = useText();
  if (myDay.streak === 0) {
    return <p className="mt-4">{t.streak.start}</p>;
  }
  return (
    <p className="mt-4">
      <span className="font-semibold">{t.streak.long(myDay.streak)}</span>{" "}
      {myDay.plays.some((play) => play.official)
        ? t.streak.keepTomorrow
        : t.streak.keepToday}
    </p>
  );
}
