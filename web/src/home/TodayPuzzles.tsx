import {
  difficultyName,
  formatCountdown,
  puzzlesOf,
  tierName,
  type Daily,
} from "../daily";
import { useText } from "../i18n/language";
import { FlameIcon, GridIcon } from "../icons";
import { formatTime, playOf, type MyDay, type Play } from "../plays";
import { archivePath, dailyPath, GENRES, type Genre } from "../routes";
import { useDaily, useNow } from "../use-daily";
import { useMyDay } from "../use-plays";

const LINK =
  "font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:decoration-brand-700 dark:text-brand-300 dark:decoration-brand-600 dark:hover:decoration-brand-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
/** One card per puzzle: a row on a phone, a column on a wider screen. */
const CARD =
  "group flex h-full items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition-colors hover:border-brand-400 sm:flex-col sm:items-stretch sm:gap-3 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-brand-400";

/**
 * Today's puzzles of every genre on the top page, with the visitor's times
 * and streak, and when the next ones come out.
 */
export default function TodayPuzzles() {
  const t = useText();
  const state = useDaily(null);
  return (
    <section aria-labelledby="today">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="today" className="text-xl font-bold tracking-tight">
          {t.common.todaysPuzzles}
        </h2>
        {state.status === "ok" && <NextPuzzles daily={state.daily} />}
      </div>
      {state.status === "loading" && <Placeholder />}
      {state.status === "ok" && <Puzzles daily={state.daily} />}
      {(state.status === "not-published" || state.status === "not-found") && (
        <p className="mt-4">{t.common.notReady}</p>
      )}
      {state.status === "error" && (
        <p className="mt-4">{t.today.error(state.message)}</p>
      )}
    </section>
  );
}

/** The date, and how long until the next puzzles. */
function NextPuzzles({ daily }: { daily: Daily }) {
  const t = useText();
  const now = useNow(30_000);
  return (
    <p className={`${NOTE} tabular-nums`}>
      {daily.date}
      {now < daily.endsAt && (
        <> · {t.today.newPuzzles(formatCountdown(daily.endsAt - now, t))}</>
      )}
    </p>
  );
}

/** The visitor's streak, then each genre's puzzles. */
function Puzzles({ daily }: { daily: Daily }) {
  const t = useText();
  const genres = GENRES.filter((genre) => puzzlesOf(genre, daily).length > 0);
  const myDay = useMyDay(daily.date);
  const plays = myDay.status === "ok" ? myDay.myDay.plays : [];
  if (genres.length === 0) {
    return <p className="mt-4">{t.common.notReady}</p>;
  }
  return (
    <>
      {myDay.status === "ok" && <Streak myDay={myDay.myDay} />}
      {myDay.status === "error" && (
        <p className={`mt-2 ${NOTE}`}>{t.common.resultsError(myDay.message)}</p>
      )}
      {genres.map((genre) => (
        <GenrePuzzles key={genre} genre={genre} daily={daily} plays={plays} />
      ))}
    </>
  );
}

/** A genre's puzzles of the day, a card for each. */
function GenrePuzzles({
  genre,
  daily,
  plays,
}: {
  genre: Genre;
  daily: Daily;
  /** The visitor's plays of the day. */
  plays: readonly Play[];
}) {
  const t = useText();
  return (
    <>
      <div className="mt-5 flex items-baseline justify-between gap-4 text-sm">
        <h3 className="font-semibold text-gray-500 dark:text-slate-400">
          {t.genres[genre]}
        </h3>
        <a href={archivePath(genre)} className={LINK}>
          {t.common.pastPuzzles}
        </a>
      </div>
      <ul className="mt-2 grid gap-3 sm:grid-cols-3">
        {puzzlesOf(genre, daily).map((puzzle) => {
          const play = playOf(plays, puzzle.genre, puzzle.tier);
          return (
            <li key={puzzle.tier}>
              <a
                href={dailyPath(genre, daily.date, puzzle.tier)}
                className={CARD}
              >
                <GridIcon
                  n={puzzle.n}
                  className="size-11 shrink-0 text-brand-600 dark:text-brand-300"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {tierName(puzzle.tier, t)}
                  </span>
                  <span className={`block ${NOTE}`}>
                    {puzzle.n}×{puzzle.n} ·{" "}
                    {difficultyName(puzzle.difficulty, t)}
                  </span>
                </span>
                {play ? (
                  <span className="shrink-0 rounded-full bg-green-50 px-4 py-1.5 text-center text-sm font-semibold text-green-700 tabular-nums dark:bg-green-950 dark:text-green-400">
                    ✓ {formatTime(play.timeMs)}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-brand-700 px-4 py-1.5 text-center text-sm font-semibold text-white group-hover:bg-brand-800 dark:bg-brand-500 dark:group-hover:bg-brand-400">
                    {t.today.play}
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
  const t = useText();
  if (myDay.streak === 0) {
    return (
      <p className="mt-2 text-gray-700 dark:text-slate-300">
        <FlameIcon className="mr-1 inline size-5 align-[-4px] text-gray-300 dark:text-slate-600" />
        {t.streak.start}
      </p>
    );
  }
  const solvedToday = myDay.plays.some((play) => play.official);
  return (
    <p className="mt-2 text-gray-700 dark:text-slate-300">
      <FlameIcon className="mr-1 inline size-5 align-[-4px] text-seal-500" />
      <span className="font-semibold text-gray-900 dark:text-white">
        {t.streak.short(myDay.streak)}
      </span>
      {t.common.sentenceGap}
      {solvedToday ? t.streak.keepTomorrow : t.streak.keepToday}
    </p>
  );
}

/** Empty cards in the puzzles' place while they load, below the streak's. */
function Placeholder() {
  return (
    <div aria-hidden="true" className="pt-8">
      {GENRES.map((genre) => (
        <ul key={genre} className="mt-12 grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className="h-[4.875rem] animate-pulse rounded-xl bg-gray-100 sm:h-[11.125rem] dark:bg-slate-800"
            />
          ))}
        </ul>
      ))}
    </div>
  );
}
