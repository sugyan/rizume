/**
 * Everyone who solved a daily puzzle, and their times (docs/design.md, 6.3).
 */
import { apiError, usedHelp, type Play } from "./plays";

/** A player who shows others who they are (6.7). */
export interface Player {
  /** The id others know them by, on every leaderboard. */
  id: string;
  /** The login that names them, as `Identity` in account.ts has it. */
  provider: string;
  subject: string;
  handle: string | null;
}

/** One play on a puzzle's leaderboard, as the API serves it. */
export interface Entry {
  /** The play's id, which a player's own play has too. */
  id: string;
  /**
   * The play's place among the ranked ones, or null for a play with help or
   * from after the puzzle's date.
   */
  rank: number | null;
  timeMs: number;
  hintsUsed: number;
  checksUsed: number;
  official: boolean;
  /** Who played, or null for Anonymous. */
  player: Player | null;
}

/** `GET /api/leaderboard/{genre}/{date}/{tier}`. */
export interface Leaderboard {
  /**
   * The plays of everyone who solved the puzzle: the ranked ones first,
   * fastest first, then the others.
   */
  entries: Entry[];
  /** Whether the Worker left out plays after these. */
  more: boolean;
}

/** Fetches a puzzle's leaderboard. Rejects on an HTTP or network error. */
export async function fetchLeaderboard(
  genre: string,
  date: string,
  tier: string,
  signal?: AbortSignal,
): Promise<Leaderboard> {
  const response = await fetch(`/api/leaderboard/${genre}/${date}/${tier}`, {
    signal,
  });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as Leaderboard;
}

/** The fewest earlier plays that make a usual time, and the most it counts. */
const USUAL_MIN = 3;
const USUAL_MAX = 10;

/**
 * The time a player usually takes on a tier: the median of their latest
 * `USUAL_MAX` plays of it without help, or null when there are fewer than
 * `USUAL_MIN`. `plays` are theirs, newest first. The puzzle of `date`, whose
 * play the usual time is there to compare with, doesn't count.
 */
export function usualTime(
  plays: readonly Play[],
  genre: string,
  date: string,
  tier: string,
): number | null {
  const times = plays
    .filter(
      (play) =>
        play.genre === genre &&
        play.tier === tier &&
        play.date !== date &&
        !usedHelp(play),
    )
    .slice(0, USUAL_MAX)
    .map((play) => play.timeMs)
    .sort((a, b) => a - b);
  if (times.length < USUAL_MIN) return null;
  const middle = Math.floor(times.length / 2);
  return times.length % 2 === 1
    ? times[middle]
    : (times[middle - 1] + times[middle]) / 2;
}

/** A line of a leaderboard. */
export type Row =
  | { kind: "play"; entry: Entry; mine: boolean }
  /** The player's usual time, among everyone's. */
  | { kind: "usual"; timeMs: number }
  /** Plays left out. */
  | { kind: "gap" };

export interface Rows {
  /** The ranked plays, fastest first, with the player's usual time. */
  ranked: Row[];
  /** The plays with help, and those from after the puzzle's date. */
  others: Row[];
  /** Whether asking for `all` shows more. */
  folded: boolean;
}

/** The most rows that show without folding, and how many a folded list keeps. */
const MOST_ROWS = 10;
const TOP_ROWS = 5;

/**
 * The rows to show a player who solved the puzzle. `mine` is their play, and
 * `usualMs` their usual time (`usualTime`), which shows only beside a ranked
 * play. Unless `all`, a long list folds to its top and the rows around the
 * player's own.
 */
export function leaderboardRows(
  { entries }: Leaderboard,
  mine: Play,
  usualMs: number | null,
  all: boolean,
): Rows {
  const ranked: Row[] = [];
  const others: Row[] = [];
  for (const entry of entries) {
    const rows = entry.rank === null ? others : ranked;
    rows.push({ kind: "play", entry, mine: entry.id === mine.id });
  }
  if (!entries.some((entry) => entry.id === mine.id)) {
    // The Worker's list ends before it, so its rank isn't known.
    const rows = mine.official && !usedHelp(mine) ? ranked : others;
    const entry = { ...mine, rank: null, player: null };
    rows.push({ kind: "gap" }, { kind: "play", entry, mine: true });
  }
  if (usualMs !== null && ranked.some(isMine)) {
    const slower = ranked.findIndex(
      (row) => row.kind === "play" && row.entry.timeMs > usualMs,
    );
    ranked.splice(slower === -1 ? ranked.length : slower, 0, {
      kind: "usual",
      timeMs: usualMs,
    });
  }
  if (all || ranked.length + others.length <= MOST_ROWS) {
    return { ranked, others, folded: false };
  }
  return {
    ranked: fold(ranked, TOP_ROWS),
    others: fold(others, Math.max(0, TOP_ROWS - ranked.length)),
    folded: true,
  };
}

function isMine(row: Row): boolean {
  return row.kind === "play" && row.mine;
}

/** The first `top` of `rows`, and the player's own with the ones beside it. */
function fold(rows: readonly Row[], top: number): Row[] {
  const mine = rows.findIndex(isMine);
  if (mine < top) return rows.slice(0, top);
  const from = Math.max(top, mine - 1);
  const gap: Row[] =
    from > top && rows[from].kind !== "gap" ? [{ kind: "gap" }] : [];
  return [...rows.slice(0, top), ...gap, ...rows.slice(from, mine + 2)];
}
