import { useState } from "react";
import { useText } from "./i18n/language";
import { leaderboardRows, usualTime, type Row } from "./leaderboard";
import { PlayerMark, UsualMark } from "./PlayerMark";
import { formatTime, playNotes, type Play } from "./plays";
import type { LeaderboardState } from "./use-leaderboard";
import { useMyPlays } from "./use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const BOX = "mt-4 w-full max-w-md rounded-lg border";

/**
 * Everyone who solved a puzzle, for a player who solved it too: `mine` is
 * their play. It has to read well with one player on it, so it never says
 * how few there are: the first one is told that they came first, and
 * everyone finds their own usual time among the others' (docs/design.md,
 * 6.3).
 */
export default function LeaderboardPanel({
  state,
  mine,
}: {
  state: LeaderboardState;
  mine: Play;
}) {
  const t = useText();
  const myPlays = useMyPlays();
  const [all, setAll] = useState(false);

  // Both at once, so that no row moves when the other one arrives.
  if (state.status === "loading" || myPlays.status === "loading") {
    return (
      <div
        aria-hidden="true"
        className={`h-40 animate-pulse border-transparent bg-gray-100 dark:bg-slate-800 ${BOX}`}
      />
    );
  }
  if (state.status === "error") {
    return (
      <p className={`mt-4 w-full max-w-md ${NOTE}`}>
        {t.leaderboard.error(state.message)}
      </p>
    );
  }
  const { leaderboard } = state;
  const otherPlayers = leaderboard.entries.filter(
    (entry) => entry.id !== mine.id,
  ).length;
  const usual =
    myPlays.status === "ok"
      ? usualTime(myPlays.myPlays.plays, mine.genre, mine.date, mine.tier)
      : null;
  const { ranked, others, folded } = leaderboardRows(
    leaderboard,
    mine,
    usual,
    all,
  );
  return (
    <section
      aria-labelledby="leaderboard"
      className={`border-gray-300 pt-3 pb-1 dark:border-slate-600 ${BOX}`}
    >
      <h2 id="leaderboard" className="px-3 font-semibold">
        {t.leaderboard.heading}
      </h2>
      <p className={`px-3 ${NOTE}`}>
        {otherPlayers === 0
          ? t.leaderboard.first
          : t.leaderboard.youAndOthers(otherPlayers, leaderboard.more)}
      </p>
      {ranked.length > 0 && <Rows rows={ranked} />}
      {others.length > 0 && (
        <>
          {ranked.length > 0 && (
            <h3 className="mt-3 px-3 text-xs text-gray-500 dark:text-slate-400">
              {t.leaderboard.others}
            </h3>
          )}
          <Rows rows={others} />
        </>
      )}
      {folded && (
        <p className="px-3 py-2 text-sm">
          <button
            type="button"
            onClick={() => setAll(true)}
            className={`cursor-pointer ${LINK}`}
          >
            {t.leaderboard.showMore}
          </button>
        </p>
      )}
    </section>
  );
}

function Rows({ rows }: { rows: readonly Row[] }) {
  return (
    <ul className="mt-2">
      {rows.map((row, i) => (
        <RowItem key={row.kind === "play" ? row.entry.id : i} row={row} />
      ))}
    </ul>
  );
}

/** A rank, a mark, who played, and their time. */
const ROW = "flex items-center gap-2.5 px-3 py-1.5";
const RANK =
  "w-5 shrink-0 text-right text-xs tabular-nums text-gray-500 dark:text-slate-400";

function RowItem({ row }: { row: Row }) {
  const t = useText();
  if (row.kind === "gap") {
    return (
      <li aria-hidden="true" className={`${ROW} text-gray-400`}>
        <span className={RANK}>⋮</span>
      </li>
    );
  }
  if (row.kind === "usual") {
    return (
      <li className={`${ROW} text-gray-500 dark:text-slate-400`}>
        <span className={RANK} />
        <UsualMark className="size-6 shrink-0 text-gray-400 dark:text-slate-500" />
        <span className="flex-1">{t.leaderboard.usual}</span>
        <span className="tabular-nums">{formatTime(row.timeMs)}</span>
      </li>
    );
  }
  const { entry, mine } = row;
  const notes = playNotes(entry, t);
  return (
    <li
      className={`${ROW} ${mine ? "bg-brand-50 font-semibold dark:bg-brand-950" : ""}`}
    >
      <span className={RANK}>{entry.rank}</span>
      <PlayerMark id={entry.id} mine={mine} className="size-6 shrink-0" />
      <span className="min-w-0 flex-1">
        {mine ? t.leaderboard.you : t.leaderboard.anonymous}
        {notes.length > 0 && (
          <span className={`ml-2 font-normal ${NOTE}`}>
            {notes.join(" · ")}
          </span>
        )}
      </span>
      <span className="tabular-nums">{formatTime(entry.timeMs)}</span>
    </li>
  );
}

/** How many marks fit beside the number of players on a phone. */
const MARKS = 3;

/**
 * How many players solved a puzzle, for one who hasn't yet, with some of
 * their marks but not their times, so that nobody starts in a hurry.
 */
export function SolvedBy({ state }: { state: LeaderboardState }) {
  const t = useText();
  // Keeps its line while empty, so that Start doesn't move when it fills.
  const line =
    "mb-3 flex min-h-6 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm";
  if (state.status !== "ok") return <p className={line} />;
  const { entries, more } = state.leaderboard;
  if (entries.length === 0) {
    return <p className={line}>{t.leaderboard.none}</p>;
  }
  return (
    <p className={line}>
      <span className="flex gap-1">
        {entries.slice(0, MARKS).map((entry) => (
          <PlayerMark key={entry.id} id={entry.id} className="size-6" />
        ))}
      </span>
      {t.leaderboard.solved(entries.length, more)}
    </p>
  );
}
