/**
 * The visitor's plays of daily puzzles, and their streak (docs/design.md,
 * sections 6.1, 6.4 and 8). The Worker keeps them for the visitor's user,
 * whether or not they logged in.
 */
import { genreOrder, tierOrder } from "./daily";
import type { Dictionary } from "./i18n/en";
import type { StoredLog } from "./replay/log";

/** A completed daily puzzle, as the API serves it to anyone. */
export interface PublicPlay {
  id: string;
  date: string;
  genre: string;
  tier: string;
  /** The time on the timer, in milliseconds. */
  timeMs: number;
  hintsUsed: number;
  checksUsed: number;
  /** Solved on the puzzle's own date. Only these count toward the streak. */
  official: boolean;
}

/** A completed daily puzzle, as the API serves it to its player. */
export interface Play extends PublicPlay {
  /** When the Worker stored it, epoch ms. */
  createdAt: number;
}

/** `GET /api/me/daily/{date}`: the visitor's plays of a date's puzzles. */
export interface MyDay {
  date: string;
  plays: Play[];
  /** Days in a row, up to today, with a puzzle solved on its date (6.4). */
  streak: number;
}

/** `GET /api/me/plays`: the visitor's plays, newest first. */
export interface MyPlays {
  plays: Play[];
  streak: number;
}

/**
 * The most plays that `GET /api/me/plays` without dates and
 * `GET /api/players/{id}` list: `HISTORY_LIMIT` in
 * crates/server/src/plays.rs.
 */
export const HISTORY_LIMIT = 100;

/** A completed play, as `POST /api/plays` takes it. */
export interface Submission {
  date: string;
  genre: string;
  tier: string;
  timeMs: number;
  hintsUsed: number;
  checksUsed: number;
  /** The completed board, in the stored solution's JSON shape. */
  finalBoard: unknown;
  log: StoredLog;
}

export type SubmitResult =
  /** The play was stored. */
  | { status: "stored"; play: Play; streak: number }
  /** The visitor had played this puzzle already, and that play stands. */
  | { status: "earlier"; play: Play; streak: number }
  /**
   * The Worker refused the play (`code` says why), or failed, in which case
   * trying again may work.
   */
  | { status: "error"; code: string | null; message: string; retry: boolean };

/** The error the API sent, if the body is one. */
export async function apiError(
  response: Response,
): Promise<{ code: string | null; message: string }> {
  const body: unknown = await response.json().catch(() => null);
  const error = (body as { error?: { code?: unknown; message?: unknown } })
    ?.error;
  return {
    code: typeof error?.code === "string" ? error.code : null,
    message:
      typeof error?.message === "string"
        ? error.message
        : `HTTP ${response.status}`,
  };
}

/**
 * Fetches the visitor's plays of a date's puzzles, and their streak. Rejects
 * on an HTTP or network error.
 */
export async function fetchMyDay(
  date: string,
  signal?: AbortSignal,
): Promise<MyDay> {
  const response = await fetch(`/api/me/daily/${date}`, { signal });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as MyDay;
}

/** The dates from `from` to `to`, both included. */
export interface DateRange {
  from: string;
  to: string;
}

/**
 * Fetches the visitor's latest plays, or all their plays of the puzzles of
 * `dates`, and their streak. Rejects on an HTTP or network error.
 */
export async function fetchMyPlays(
  dates: DateRange | null,
  signal?: AbortSignal,
): Promise<MyPlays> {
  const query = dates === null ? "" : `?from=${dates.from}&to=${dates.to}`;
  const response = await fetch(`/api/me/plays${query}`, { signal });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as MyPlays;
}

/**
 * Sends a completed play. Never throws for an HTTP error; a network error
 * rejects as `fetch` does.
 */
export async function submitPlay(
  submission: Submission,
): Promise<SubmitResult> {
  const response = await fetch("/api/plays", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(submission),
  });
  if (response.status === 201 || response.status === 200) {
    const { play, streak } = (await response.json()) as {
      play: Play;
      streak: number;
    };
    return {
      status: response.status === 201 ? "stored" : "earlier",
      play,
      streak,
    };
  }
  return {
    status: "error",
    ...(await apiError(response)),
    retry: response.status >= 500,
  };
}

/** The play of a genre and tier among `plays`, if there is one. */
export function playOf(
  plays: readonly Play[],
  genre: string,
  tier: string,
): Play | undefined {
  return plays.find((play) => play.genre === genre && play.tier === tier);
}

/** Plays of the puzzles that one page lists: a genre's, of one day. */
export interface PlayDay {
  date: string;
  genre: string;
  plays: PublicPlay[];
}

/**
 * Plays by day and genre, newest day first, as `GET /api/me/plays` lists
 * them. Each day's plays come in the order its page lists the puzzles.
 */
export function byDay(plays: readonly PublicPlay[]): PlayDay[] {
  const days = new Map<string, PlayDay>();
  for (const play of plays) {
    const { date, genre } = play;
    const key = `${date}/${genre}`;
    const day = days.get(key);
    if (day) day.plays.push(play);
    else days.set(key, { date, genre, plays: [play] });
  }
  for (const day of days.values()) {
    day.plays.sort(
      (a, b) =>
        tierOrder(a.tier) - tierOrder(b.tier) || a.tier.localeCompare(b.tier),
    );
  }
  return [...days.values()].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      genreOrder(a.genre) - genreOrder(b.genre) ||
      a.genre.localeCompare(b.genre),
  );
}

/** Whether a play used a hint or a check, and so can't be ranked (6.3). */
export function usedHelp(
  play: Pick<Play, "hintsUsed" | "checksUsed">,
): boolean {
  return play.hintsUsed > 0 || play.checksUsed > 0;
}

/**
 * What else to say about a play: the hints and checks it used, and whether it
 * came after its day.
 */
export function playNotes(
  play: Pick<Play, "hintsUsed" | "checksUsed" | "official">,
  t: Dictionary,
): string[] {
  const notes: string[] = [];
  if (play.hintsUsed > 0) notes.push(t.records.hints(play.hintsUsed));
  if (play.checksUsed > 0) notes.push(t.records.checks(play.checksUsed));
  if (!play.official) notes.push(t.records.late);
  return notes;
}

/** A time on the timer, such as "0:07", "12:34" or "1:02:03". */
export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const s = String(seconds % 60).padStart(2, "0");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}:${s}`;
  const m = String(minutes % 60).padStart(2, "0");
  return `${Math.floor(minutes / 60)}:${m}:${s}`;
}
