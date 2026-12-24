import {
  parseArchiveSearch,
  type PastDay,
  type PuzzleSummary,
} from "../archive";
import { difficultyName, puzzlesOf, tierName, tiersOf } from "../daily";
import { useText } from "../i18n/language";
import { formatTime, playOf, type Play } from "../plays";
import { archivePath, dailyPath, dayPath, type Genre } from "../routes";
import { usePastDays } from "../use-archive";
import { useMyPlays } from "../use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";
/** A puzzle's tile. It is as high with a time in it as without. */
const TILE =
  "flex h-11 flex-col items-center justify-center rounded-lg border text-xs whitespace-nowrap";
const TILE_OPEN =
  "border-gray-300 hover:bg-gray-100 dark:border-slate-600 dark:hover:bg-slate-800";
const TILE_SOLVED =
  "border-green-600/40 bg-green-50 hover:bg-green-100 dark:border-green-400/40 dark:bg-green-950 dark:hover:bg-green-900";

/**
 * Past days' puzzles of a genre, solved or not, at /{genre}/archive: 14 days a
 * page, newest first, starting at today or at the date in `?to=`.
 */
export default function Archive({ genre }: { genre: Genre }) {
  const t = useText();
  // Links between the archive's pages load a new page, so this stays the same.
  const to = parseArchiveSearch(window.location.search);
  const state = usePastDays(to);
  // The API lists every genre's days, and this genre may have come later than
  // others: a page that goes back past its first day is its last one.
  const all = state.status === "ok" ? state.pastDays.days : [];
  const days = all.filter((day) => puzzlesOf(genre, day).length > 0);
  const hasOlder = days.at(-1) === all.at(-1);
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.genres[genre]}</h1>
      <p className="mt-1 text-gray-600 dark:text-slate-400">
        {t.common.pastPuzzles}
      </p>
      {state.status === "loading" && (
        <p className="mt-6">{t.common.loadingPuzzles}</p>
      )}
      {state.status === "ok" &&
        (days.length === 0 ? (
          <p className="mt-6">{t.archive.none}</p>
        ) : (
          <Days genre={genre} days={days} />
        ))}
      {state.status === "error" && (
        <p className="mt-6">{t.common.puzzlesError(state.message)}</p>
      )}
      <Pages
        genre={genre}
        older={state.status === "ok" && hasOlder ? state.pastDays.older : null}
        isNewest={to === null}
      />
    </main>
  );
}

/**
 * The days, newest first, with a column for each tier. A day's date is above
 * its puzzles on a phone, and beside them on a wider screen.
 */
function Days({ genre, days }: { genre: Genre; days: PastDay[] }) {
  const t = useText();
  const tiers = tiersOf(days.flatMap((day) => puzzlesOf(genre, day)));
  const columns = {
    gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))`,
  };
  const myPlays = useMyPlays({
    from: days[days.length - 1].date,
    to: days[0].date,
  });
  const plays = myPlays.status === "ok" ? myPlays.myPlays.plays : [];
  return (
    <>
      {myPlays.status === "error" && (
        <p className={`mt-4 ${NOTE}`}>
          {t.common.resultsError(myPlays.message)}
        </p>
      )}
      {/* A screen reader hears the tier with each puzzle instead. */}
      <div
        aria-hidden="true"
        className="mt-6 grid gap-1.5 text-center text-xs font-semibold text-gray-500 sm:ml-28 dark:text-slate-400"
        style={columns}
      >
        {tiers.map((tier) => (
          <span key={tier}>{tierName(tier, t)}</span>
        ))}
      </div>
      <ul className="mt-3 space-y-3.5 sm:mt-2 sm:space-y-2">
        {days.map((day) => {
          const dayPlays = plays.filter((play) => play.date === day.date);
          return (
            <li key={day.date} className="sm:flex sm:items-center">
              <h2 className="mb-1 text-sm font-semibold sm:mb-0 sm:w-28">
                <a href={dayPath(genre, day.date)} className={LINK}>
                  {day.date}
                </a>
              </h2>
              <ul className="grid flex-1 gap-1.5" style={columns}>
                {puzzlesOf(genre, day).map((puzzle) => (
                  <li
                    key={puzzle.tier}
                    style={{ gridColumn: tiers.indexOf(puzzle.tier) + 1 }}
                  >
                    <Puzzle
                      date={day.date}
                      puzzle={puzzle}
                      play={playOf(dayPlays, puzzle.genre, puzzle.tier)}
                    />
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** A link to a puzzle, with the visitor's time if they solved it. */
function Puzzle({
  date,
  puzzle,
  play,
}: {
  date: string;
  puzzle: PuzzleSummary;
  play: Play | undefined;
}) {
  const t = useText();
  return (
    <a
      href={dailyPath(puzzle.genre, date, puzzle.tier)}
      className={`${TILE} ${play ? TILE_SOLVED : TILE_OPEN}`}
    >
      <span className="sr-only">{tierName(puzzle.tier, t)}</span>
      <span className="text-gray-600 dark:text-slate-400">
        {puzzle.n}×{puzzle.n} · {difficultyName(puzzle.difficulty, t)}
      </span>
      {play && (
        <span className={`font-semibold ${SOLVED}`}>
          ✓ {formatTime(play.timeMs)}
        </span>
      )}
    </a>
  );
}

/**
 * Links to the next page back, which starts at `older`, and to the newest
 * page from any other. Older days are on the left, as on a day's page.
 */
function Pages({
  genre,
  older,
  isNewest,
}: {
  genre: Genre;
  older: string | null;
  isNewest: boolean;
}) {
  const t = useText();
  return (
    <p className="mt-6 flex justify-between gap-4 text-sm">
      {older !== null && (
        <a href={archivePath(genre, older)} className={LINK}>
          ← {t.archive.older}
        </a>
      )}
      {!isNewest && (
        <a href={archivePath(genre)} className={`ml-auto ${LINK}`}>
          {t.archive.latest} →
        </a>
      )}
    </p>
  );
}
