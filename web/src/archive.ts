/**
 * The archive of past days: a page of it lists 14 days, newest first
 * (docs/design.md, sections 3.3 and 5.4).
 */
import { puzzlesOf, type DailyPuzzle } from "./daily";
import { apiError } from "./plays";
import { isDate, type Genre } from "./routes";

/** What the archive says about a daily puzzle: all but the puzzle itself. */
export type PuzzleSummary = Omit<DailyPuzzle, "puzzle">;

/** A date and its puzzles, every genre and tier. */
export interface PastDay {
  date: string;
  puzzles: PuzzleSummary[];
}

/** `GET /api/days`: a page of the archive. */
export interface PastDays {
  /** The page's days with puzzles, newest first. */
  days: PastDay[];
  /** The newest date with puzzles before this page, or null if none. */
  older: string | null;
}

/**
 * Reads the date that a page of the archive starts at from a query string
 * such as `?to=2026-12-08`. Returns null, for the newest page, when the query
 * names no date.
 */
export function parseArchiveSearch(search: string): string | null {
  const to = new URLSearchParams(search).get("to");
  return to !== null && isDate(to) ? to : null;
}

/**
 * Fetches the page of the archive that starts at the date `to`, or the newest
 * when `to` is null. Rejects on an HTTP or network error.
 */
export async function fetchPastDays(
  to: string | null,
  signal?: AbortSignal,
): Promise<PastDays> {
  const query = to === null ? "" : `?to=${to}`;
  const response = await fetch(`/api/days${query}`, { signal });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as PastDays;
}

/** The tiers of these days' puzzles of a genre, as a day lists them. */
export function tiersOf(genre: Genre, days: readonly PastDay[]): string[] {
  const puzzles = days.flatMap((day) => day.puzzles);
  return [...new Set(puzzlesOf(genre, { puzzles }).map((p) => p.tier))];
}
