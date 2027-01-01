import { useState } from "react";
import type { Look } from "./bluesky";
import { useText } from "./i18n/language";
import { PlayIcon } from "./icons";
import {
  leaderboardRows,
  type Entry,
  type Mine,
  type Row,
} from "./leaderboard";
import { PlayerIcon, UsualMark } from "./PlayerMark";
import { formatTime, playNotes, usedHelp } from "./plays";
import { playerPath } from "./routes";
import { SeenAs } from "./SeenAs";
import { useMe } from "./use-account";
import type { LeaderboardState } from "./use-leaderboard";
import { useLooks, useMyLook } from "./use-profiles";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
/** The panel's own frame, when it stands on the page. */
const FRAME = "mt-4 w-full max-w-md rounded-lg border";

/** What the leaderboard of a daily puzzle has beside everyone's times. */
export interface DailyPlays {
  /** The player's usual time, if they have one. */
  usualMs: number | null;
  /** The path of the replay of the play with this id. */
  replayOf: (id: string) => string;
}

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
  daily = null,
  framed = true,
}: {
  state: LeaderboardState;
  mine: Mine;
  /** What only the plays of a daily puzzle have. */
  daily?: DailyPlays | null;
  /** False in a dialog, which has a frame already. */
  framed?: boolean;
}) {
  const t = useText();
  const me = useMe();
  // From `me` and not from the list, since the visitor may choose while they
  // look at it.
  const myLook = useMyLook(
    me.status === "ok" && me.me.showName === true ? me.me : null,
  );
  const [all, setAll] = useState(false);

  // All at once, so that nothing moves when the last one arrives.
  if (state.status === "loading" || me.status === "loading") {
    return (
      <div
        aria-hidden="true"
        className={`h-40 animate-pulse bg-gray-100 ${framed ? `border-transparent dark:bg-slate-800 ${FRAME}` : "my-2 rounded-lg dark:bg-slate-700"}`}
      />
    );
  }
  if (state.status === "error") {
    return (
      <p className={`w-full max-w-md ${framed ? "mt-4" : "p-3"} ${NOTE}`}>
        {t.leaderboard.error(state.message)}
      </p>
    );
  }
  const { leaderboard } = state;
  const otherPlayers = leaderboard.entries.filter(
    (entry) => entry.id !== mine.id,
  ).length;
  const { ranked, others, folded } = leaderboardRows(
    leaderboard,
    mine,
    daily && daily.usualMs,
    all,
  );
  const shared = { myLook, replayOf: daily && daily.replayOf };
  return (
    <section
      aria-labelledby="leaderboard"
      className={`border-gray-300 pt-3 pb-1 dark:border-slate-600 ${framed ? FRAME : ""}`}
    >
      <h2 id="leaderboard" className="px-3 font-semibold">
        {t.leaderboard.heading}
      </h2>
      <p className={`px-3 ${NOTE}`}>
        {otherPlayers === 0
          ? t.leaderboard.first
          : t.leaderboard.youAndOthers(otherPlayers, leaderboard.more)}
      </p>
      {ranked.length > 0 && <Rows rows={ranked} {...shared} />}
      {others.length > 0 && (
        <>
          {ranked.length > 0 && (
            <h3 className="mt-3 px-3 text-xs text-gray-500 dark:text-slate-400">
              {daily ? t.leaderboard.others : t.leaderboard.helped}
            </h3>
          )}
          <Rows rows={others} {...shared} />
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
      {me.status === "ok" && (
        <SeenAs
          me={me.me}
          ranked={mine.official && !usedHelp(mine)}
          markId={mine.id}
          replays={daily !== null}
        />
      )}
    </section>
  );
}

/** Rows of the list. `myLook` is what others see of the visitor. */
function Rows({
  rows,
  myLook,
  replayOf,
}: {
  rows: readonly Row[];
  myLook: Look;
  /** Null where there are no replays. */
  replayOf: DailyPlays["replayOf"] | null;
}) {
  const lookOf = useLooks(
    rows.flatMap((row) => (row.kind === "play" && !row.mine ? row.entry : [])),
  );
  return (
    <ul className="mt-2">
      {rows.map((row, i) =>
        row.kind === "play" ? (
          <PlayRow
            key={row.entry.id}
            entry={row.entry}
            mine={row.mine}
            look={row.mine ? myLook : lookOf(row.entry)}
            // Visitors can always watch their own.
            replay={
              replayOf && (row.mine || row.entry.replay)
                ? replayOf(row.entry.id)
                : null
            }
          />
        ) : (
          <OtherRow key={i} row={row} />
        ),
      )}
    </ul>
  );
}

/** A rank, a mark, who played, their time, and their replay. */
const ROW = "flex items-center gap-2.5 px-3 py-1.5";
const RANK =
  "w-5 shrink-0 text-right text-xs tabular-nums text-gray-500 dark:text-slate-400";

/** As wide as the button that opens a replay, so that the times line up. */
const REPLAY = "-my-1 -mr-1.5 -ml-1 size-9 shrink-0";

/**
 * One play. A tap on its button opens its replay, if the visitor can watch it.
 * A tap anywhere else opens the page of a player who shows their name; the
 * visitor's own is linked below the list.
 */
function PlayRow({
  entry,
  mine,
  look: { handle, icons },
  replay,
}: {
  entry: Entry;
  mine: boolean;
  look: Look;
  /** The replay's path, or null. */
  replay: string | null;
}) {
  const t = useText();
  const name = mine
    ? t.leaderboard.you
    : handle === null
      ? t.names.anonymous
      : `@${handle}`;
  const notes = playNotes(entry, t);
  return (
    <li
      className={`relative has-[a]:hover:bg-gray-50 dark:has-[a]:hover:bg-slate-700/50 ${ROW} ${mine ? "bg-brand-50 font-semibold dark:bg-brand-950" : ""}`}
    >
      <span className={RANK}>{entry.rank}</span>
      <PlayerIcon
        icons={icons}
        id={entry.player?.id ?? entry.id}
        mine={mine}
        className="size-7 shrink-0"
      />
      {/* The notes go below a name that leaves them no room. */}
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
        {!mine && handle !== null && entry.player !== null ? (
          <a
            href={playerPath(entry.player.id)}
            title={name}
            className="truncate underline decoration-gray-300 underline-offset-4 after:absolute after:inset-0 dark:decoration-slate-600"
          >
            {name}
          </a>
        ) : (
          <span className="truncate" title={name}>
            {name}
          </span>
        )}
        {notes.length > 0 && (
          <span className={`font-normal ${NOTE}`}>{notes.join(" · ")}</span>
        )}
      </span>
      <span className="tabular-nums">{formatTime(entry.timeMs)}</span>
      {replay === null ? (
        <span className={REPLAY} />
      ) : (
        <a
          href={replay}
          aria-label={mine ? t.replays.watchYours : t.replays.watch(name)}
          title={t.replays.heading}
          // Above the link that covers the row.
          className={`relative flex items-center justify-center rounded-full text-brand-700 hover:bg-brand-100 dark:text-brand-300 dark:hover:bg-brand-800 ${REPLAY}`}
        >
          <PlayIcon className="size-5" />
        </a>
      )}
    </li>
  );
}

/** The player's usual time, or plays left out. */
function OtherRow({ row }: { row: Exclude<Row, { kind: "play" }> }) {
  const t = useText();
  if (row.kind === "gap") {
    return (
      <li aria-hidden="true" className={`${ROW} text-gray-400`}>
        <span className={RANK}>⋮</span>
      </li>
    );
  }
  return (
    <li className={`${ROW} text-gray-500 dark:text-slate-400`}>
      <span className={RANK} />
      <UsualMark className="size-7 shrink-0 text-gray-400 dark:text-slate-500" />
      <span className="flex-1">{t.leaderboard.usual}</span>
      <span className="tabular-nums">{formatTime(row.timeMs)}</span>
      <span className={REPLAY} />
    </li>
  );
}

/** How many marks fit beside the number of players on a phone. */
const MARKS = 3;

/**
 * How many players solved a puzzle, for one who hasn't yet, with some of
 * their icons or marks but not their times, so that nobody starts in a hurry.
 */
export function SolvedBy({ state }: { state: LeaderboardState }) {
  const t = useText();
  const entries = state.status === "ok" ? state.leaderboard.entries : [];
  // Players who show who they are come first.
  const some = [
    ...entries.filter(({ player }) => player !== null),
    ...entries.filter(({ player }) => player === null),
  ].slice(0, MARKS);
  const lookOf = useLooks(some);

  // Keeps its line while empty, so that Start doesn't move when it fills.
  const line =
    "mb-3 flex min-h-6 flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm";
  if (state.status !== "ok") return <p className={line} />;
  if (entries.length === 0) {
    return <p className={line}>{t.leaderboard.none}</p>;
  }
  return (
    <p className={line}>
      <span className="flex gap-1">
        {some.map((entry) => (
          <PlayerIcon
            key={entry.id}
            icons={lookOf(entry).icons}
            id={entry.player?.id ?? entry.id}
            className="size-6"
          />
        ))}
      </span>
      {t.leaderboard.solved(entries.length, state.leaderboard.more)}
    </p>
  );
}
