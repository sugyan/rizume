/**
 * The visitor's plays of daily puzzles, and their streak (docs/design.md,
 * sections 6.1, 6.4 and 8). The Worker keeps them for the visitor's user,
 * whether or not they logged in.
 */
import type { StoredLog } from "./replay/log";

/** A completed daily puzzle, as the API serves it. */
export interface Play {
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
async function apiError(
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

/** A time on the timer, such as "0:07", "12:34" or "1:02:03". */
export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const s = String(seconds % 60).padStart(2, "0");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}:${s}`;
  const m = String(minutes % 60).padStart(2, "0");
  return `${Math.floor(minutes / 60)}:${m}:${s}`;
}

/** A number of days in words, such as "1 day" or "3 days". */
export function formatDays(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}
