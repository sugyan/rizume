import {
  formatCountdown,
  puzzlesOf,
  tierName,
  tiersOf,
  type Daily,
  type DailyPuzzle,
} from "../daily";
import { useText } from "../i18n/language";
import { FlameIcon } from "../icons";
import { formatTime, playOf, type MyDay, type Play } from "../plays";
import { archivePath, dailyPath, GENRES, type Genre } from "../routes";
import Stamp from "../Stamp";
import { useNow, type DailyState } from "../use-daily";
import { useMyDay } from "../use-plays";

const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const LINE = "border-gray-200 dark:border-slate-700";
/** The size of a stamp, and of the empty place for one. */
const ROUND = "size-16 sm:size-18";
/** How the stamps lean, as they do from a hand. */
const LEANS = ["-rotate-9", "-rotate-3", "-rotate-13", "-rotate-6"];

/**
 * Today's puzzles of every genre on the top page, as a card that fills with
 * stamps, with the visitor's times and streak, and when the next ones come out
 * (docs/design.md, section 3.3).
 */
export default function TodayPuzzles({
  state,
}: {
  /** Today's puzzles, or how loading them went. */
  state: DailyState;
}) {
  const t = useText();
  return (
    <section aria-labelledby="today">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="today" className="scroll-mt-6 text-xl font-bold tracking-tight">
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

/** The visitor's streak, then the card. */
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
      {/* Room for the streak, which takes two lines on a phone. */}
      {myDay.status === "loading" && <div className="mt-2 h-12 sm:h-6" />}
      {myDay.status === "ok" && <Streak myDay={myDay.myDay} />}
      {myDay.status === "error" && (
        <p className={`mt-2 ${NOTE}`}>{t.common.resultsError(myDay.message)}</p>
      )}
      <Card genres={genres} daily={daily} plays={plays} />
    </>
  );
}

/**
 * The day's puzzles on one card, a row for each genre and a column for each
 * tier. A genre's name is above its puzzles on a phone, and beside them on a
 * wider screen.
 */
function Card({
  genres,
  daily,
  plays,
}: {
  /** The genres that have puzzles on the day. */
  genres: readonly Genre[];
  daily: Daily;
  /** The visitor's plays of the day. */
  plays: readonly Play[];
}) {
  const t = useText();
  const tiers = tiersOf(genres.flatMap((genre) => puzzlesOf(genre, daily)));
  const columns = {
    gridTemplateColumns: `repeat(${tiers.length}, minmax(0, 1fr))`,
  };
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60">
      {/* A screen reader hears the tier with each puzzle instead. */}
      <div
        aria-hidden="true"
        className="grid bg-gray-50 py-2 text-center text-xs font-semibold text-gray-600 sm:pl-52 sm:text-sm dark:bg-slate-800 dark:text-slate-300"
        style={columns}
      >
        {tiers.map((tier) => (
          <span key={tier}>{tierName(tier, t)}</span>
        ))}
      </div>
      {genres.map((genre, row) => (
        <div key={genre} className={`border-t sm:flex ${LINE}`}>
          <div className="flex items-baseline justify-between gap-3 px-3 pt-2.5 sm:w-52 sm:shrink-0 sm:flex-col sm:justify-center sm:gap-0.5 sm:px-6 sm:pt-0">
            <h3 className="font-semibold sm:text-lg">{t.genres[genre]}</h3>
            <a
              href={archivePath(genre)}
              className="text-xs text-gray-500 underline decoration-gray-300 underline-offset-2 hover:text-brand-700 hover:decoration-brand-700 sm:text-sm dark:text-slate-400 dark:decoration-slate-600 dark:hover:text-brand-300 dark:hover:decoration-brand-300"
            >
              {t.common.pastPuzzles}
            </a>
          </div>
          <ul className="grid flex-1" style={columns}>
            {puzzlesOf(genre, daily).map((puzzle) => {
              const column = tiers.indexOf(puzzle.tier);
              return (
                <li
                  key={puzzle.tier}
                  className={`${column === 0 ? "sm:border-l" : "border-l"} ${LINE}`}
                  style={{ gridColumn: column + 1 }}
                >
                  <Place
                    href={dailyPath(genre, daily.date, puzzle.tier)}
                    date={daily.date}
                    puzzle={puzzle}
                    play={playOf(plays, genre, puzzle.tier)}
                    lean={LEANS[(row + 2 * column) % LEANS.length]}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * A puzzle's place on the card, which leads to the puzzle: empty at first, and
 * with the site's stamp and the visitor's time once they solved it.
 */
function Place({
  href,
  date,
  puzzle,
  play,
  lean,
}: {
  href: string;
  date: string;
  puzzle: DailyPuzzle;
  play: Play | undefined;
  /** How the stamp leans, one of LEANS. */
  lean: string;
}) {
  const t = useText();
  const size = `${puzzle.n}×${puzzle.n}`;
  return (
    <a
      href={href}
      className="group flex h-28 flex-col items-center justify-center gap-1 text-sm tabular-nums -outline-offset-4 hover:bg-gray-50 sm:h-32 dark:hover:bg-slate-800"
    >
      <span className="sr-only">{tierName(puzzle.tier, t)}</span>
      {play ? (
        <>
          <Stamp
            date={date}
            className={`${ROUND} ${lean} text-seal-500 dark:text-seal-400`}
          />
          <span className="sr-only">
            {size} {t.daily.solved(formatTime(play.timeMs))}
          </span>
          <span aria-hidden="true" className="font-semibold">
            {formatTime(play.timeMs)}
          </span>
        </>
      ) : (
        <>
          <span
            className={`${ROUND} flex items-center justify-center rounded-full border-[1.5px] border-dashed border-brand-300 bg-brand-50/60 font-semibold text-brand-700 group-hover:border-brand-500 group-hover:bg-brand-100 dark:border-brand-500 dark:bg-brand-950/60 dark:text-brand-300 dark:group-hover:border-brand-300 dark:group-hover:bg-brand-900`}
          >
            {t.today.play}
          </span>
          <span className="text-gray-500 dark:text-slate-400">{size}</span>
        </>
      )}
    </a>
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

/**
 * An empty card in the puzzles' place while they load, below the streak's. On a
 * phone, the date takes a line above them as well.
 */
function Placeholder() {
  return (
    <div
      aria-hidden="true"
      className="mt-24 h-119 animate-pulse rounded-2xl bg-gray-100 sm:mt-12 sm:h-106 dark:bg-slate-800"
    />
  );
}
