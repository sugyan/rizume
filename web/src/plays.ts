/**
 * The visitor's plays of daily puzzles, and what they add up to
 * (docs/design.md, sections 6.1, 6.4 and 8). The Worker keeps them for the
 * visitor's user, whether or not they logged in.
 */
import { genreOrder } from "./daily";
import type { Dictionary } from "./i18n/en";
import type { StoredLog } from "./replay/log";

/** A completed daily puzzle, as the API serves it to anyone. */
export interface PublicPlay {
  id: string;
  date: string;
  genre: string;
  tier: string;
  /** The size of its board. */
  n: number;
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

/** How many daily puzzles of a genre and tier a player has solved, on any day. */
export interface Total {
  genre: string;
  tier: string;
  solved: number;
}

/** How many puzzles of a genre a player has solved in free play. */
export interface FreeTotal {
  genre: string;
  solved: number;
}

/**
 * A player's records: `GET /api/me/records` for the visitor's own, and
 * `GET /api/players/{id}` for a player's as others see them (6.4).
 */
export interface Records {
  streak: number;
  /** The longest streak there ever was, which may be the current one. */
  longestStreak: number;
  totals: Total[];
  free: FreeTotal[];
  /** All plays of the latest days with any, `RECORDS_DAYS` days at most. */
  plays: PublicPlay[];
}

/** `RECORDS_DAYS` in crates/server/src/plays.rs. */
export const RECORDS_DAYS = 30;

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

/**
 * The Worker refused a play (`code` says why), or failed, in which case trying
 * again may work.
 */
export interface SubmitError {
  status: "error";
  code: string | null;
  message: string;
  retry: boolean;
}

/** What the Worker says of a play that it has, with its `Answer`. */
export type Stored<Answer> = Answer & {
  /**
   * Whether the play was stored now, or the visitor had played this puzzle
   * already, and that play stands.
   */
  status: "stored" | "earlier";
};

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

/** Fetches the visitor's records. Rejects on an HTTP or network error. */
export async function fetchMyRecords(signal?: AbortSignal): Promise<Records> {
  const response = await fetch("/api/me/records", { signal });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as Records;
}

/**
 * Sends a completed play to one of the API's paths for them, and resolves to its
 * answer. Never throws for an HTTP error; a network error rejects as `fetch`
 * does.
 */
export async function postPlay<Answer extends object>(
  path: string,
  play: object,
): Promise<Stored<Answer> | SubmitError> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(play),
  });
  if (response.status === 201 || response.status === 200) {
    return {
      ...((await response.json()) as Answer),
      status: response.status === 201 ? "stored" : "earlier",
    };
  }
  return {
    status: "error",
    ...(await apiError(response)),
    retry: response.status >= 500,
  };
}

/** Sends a completed play of a daily puzzle. */
export function submitPlay(submission: Submission) {
  return postPlay<{ play: Play; streak: number }>("/api/plays", submission);
}

/** The play of a genre and tier among `plays`, if there is one. */
export function playOf<P extends PublicPlay>(
  plays: readonly P[],
  genre: string,
  tier: string,
): P | undefined {
  return plays.find((play) => play.genre === genre && play.tier === tier);
}

/** The plays of a day's puzzles, and their genres. */
export interface PlayDay {
  date: string;
  /** In the order the site lists them. */
  genres: string[];
  plays: PublicPlay[];
}

/** Plays by day, newest first. */
export function byDay(plays: readonly PublicPlay[]): PlayDay[] {
  const dates = [...new Set(plays.map((play) => play.date))].sort().reverse();
  return dates.map((date) => {
    const day = plays.filter((play) => play.date === date);
    const genres = [...new Set(day.map((play) => play.genre))].sort(
      (a, b) => genreOrder(a) - genreOrder(b) || a.localeCompare(b),
    );
    return { date, genres, plays: day };
  });
}

/** How many puzzles `totals` add up to. */
export function sumOf(totals: readonly { solved: number }[]): number {
  return totals.reduce((sum, { solved }) => sum + solved, 0);
}

/** How many puzzles a player has solved, daily ones and those of free play. */
export function solvedIn({ totals, free }: Records): number {
  return sumOf([...totals, ...free]);
}

/** Whether a play used a hint or a check, and so can't be ranked (6.3). */
export function usedHelp(
  play: Pick<Play, "hintsUsed" | "checksUsed">,
): boolean {
  return play.hintsUsed > 0 || play.checksUsed > 0;
}

/** The hints and checks that a play used, if any. */
export function helpNotes(
  play: Pick<Play, "hintsUsed" | "checksUsed">,
  t: Dictionary,
): string[] {
  const notes: string[] = [];
  if (play.hintsUsed > 0) notes.push(t.records.hints(play.hintsUsed));
  if (play.checksUsed > 0) notes.push(t.records.checks(play.checksUsed));
  return notes;
}

/** What else to say about a play: its help, and whether it came after its day. */
export function playNotes(
  play: Pick<Play, "hintsUsed" | "checksUsed" | "official">,
  t: Dictionary,
): string[] {
  const notes = helpNotes(play, t);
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
