import { genreName, siteDate } from "../daily";
import type { SolvedPuzzle } from "../free/api";
import { useSolved } from "../free/use-solved";
import { useWords } from "../free/use-words";
import { useText } from "../i18n/language";
import { formatTime, helpNotes } from "../plays";
import { puzzlePath } from "../routes";

const NOTE = "text-gray-600 dark:text-slate-400";

/**
 * The puzzles that the visitor solved in free play, the latest first, with a card
 * for each day on which they solved some. Each one leads to its page.
 */
export default function SolvedPuzzles() {
  const t = useText();
  const { puzzles, more, loading, error, load } = useSolved();
  return (
    <>
      <p className={`mt-3 text-sm ${NOTE}`}>{t.records.onlyYou}</p>
      <ul className="mt-3 space-y-3">
        {bySolvedDay(puzzles).map(({ date, puzzles }) => (
          <li
            key={date}
            className="overflow-hidden rounded-xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60"
          >
            <h3 className="bg-gray-50 py-1.5 pl-3 text-sm font-semibold dark:bg-slate-800">
              {date}
            </h3>
            <ul>
              {puzzles.map((puzzle) => (
                <li
                  key={puzzle.id}
                  className="border-t border-gray-200 dark:border-slate-700"
                >
                  <Puzzle puzzle={puzzle} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {error !== null && (
        <p role="alert" className="mt-3">
          {t.records.error(error)}
        </p>
      )}
      {loading && puzzles.length === 0 ? (
        <p className="mt-3">{t.records.loading}</p>
      ) : (
        (more || error !== null) && (
          <button
            type="button"
            aria-disabled={loading || undefined}
            onClick={load}
            className="mt-3 w-full cursor-pointer rounded-lg border border-gray-300 py-2 text-sm font-medium hover:border-gray-400 hover:bg-gray-50 aria-disabled:cursor-progress aria-disabled:opacity-60 dark:border-slate-600 dark:hover:border-slate-500 dark:hover:bg-slate-700/50"
          >
            {loading ? t.records.loading : t.records.more}
          </button>
        )
      )}
    </>
  );
}

/** A puzzle, with the visitor's time and the help that they used. */
function Puzzle({ puzzle }: { puzzle: SolvedPuzzle }) {
  const t = useText();
  const words = useWords(puzzle);
  const { genre, id, play } = puzzle;
  const notes = helpNotes(play, t);
  return (
    <a
      href={puzzlePath(genre, id)}
      className="flex min-h-11 items-center gap-3 px-3 py-1.5 text-sm hover:bg-gray-50 max-[380px]:text-[13px] max-[360px]:gap-2 max-[360px]:text-xs dark:hover:bg-slate-800"
    >
      <span className="w-[30%] shrink-0 font-medium">
        {genreName(genre, t)}
      </span>
      <span className={`min-w-0 break-keep ${NOTE}`}>{words.join(" · ")}</span>
      <span className="ml-auto shrink-0 text-right">
        <span className="text-[15px] tabular-nums max-[360px]:text-sm">
          {formatTime(play.timeMs)}
        </span>
        {notes.map((note) => (
          <span
            key={note}
            className="block text-[11px] leading-tight text-gray-500 dark:text-slate-400"
          >
            {note}
          </span>
        ))}
      </span>
    </a>
  );
}

/** Puzzles by the site's day on which they were solved, in the order given. */
function bySolvedDay(puzzles: readonly SolvedPuzzle[]) {
  const days: { date: string; puzzles: SolvedPuzzle[] }[] = [];
  for (const puzzle of puzzles) {
    const date = siteDate(puzzle.play.createdAt);
    if (days.at(-1)?.date !== date) days.push({ date, puzzles: [] });
    days[days.length - 1].puzzles.push(puzzle);
  }
  return days;
}
