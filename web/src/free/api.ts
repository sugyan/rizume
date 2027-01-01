/**
 * The stored puzzles of free play, and the visitor's plays of them
 * (docs/design.md, sections 3.4 and 8).
 */
import { apiError, postPlay } from "../plays";
import type { Genre } from "../routes";
import type { Kind } from "./kind";

/** A play of a stored puzzle, as the API serves it to its player. */
export interface FreePlay {
  id: string;
  /** The time on the timer, in milliseconds. */
  timeMs: number;
  hintsUsed: number;
  checksUsed: number;
  /** When the Worker stored it, epoch ms. */
  createdAt: number;
}

/** What the API says about a stored puzzle. */
interface AboutPuzzle extends Kind {
  id: string;
  genre: string;
}

/**
 * `GET /api/puzzles/{id}`. `puzzle` is in the genre engine's own shape, without
 * its solution, as that of a daily puzzle is.
 */
export interface FreePuzzle extends AboutPuzzle {
  puzzle: unknown;
  /** The visitor's play of it, if they solved it. */
  play: FreePlay | null;
}

/** A stored puzzle that the visitor solved, in the list of them. */
export interface SolvedPuzzle extends AboutPuzzle {
  play: FreePlay;
}

/**
 * Fetches a stored puzzle. Resolves to null when there is none with this `id`,
 * and rejects on any other HTTP or network error.
 */
export async function fetchPuzzle(
  id: string,
  signal?: AbortSignal,
): Promise<FreePuzzle | null> {
  const response = await fetch(`/api/puzzles/${id}`, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as FreePuzzle;
}

/**
 * Asks for a stored puzzle of a kind that the visitor hasn't solved, other than
 * `not`. Resolves to its id, or to null when there is none. Rejects on an HTTP
 * or network error.
 */
export async function fetchNext(
  genre: Genre,
  { n, style, difficulty }: Kind,
  not: string | null,
  signal?: AbortSignal,
): Promise<string | null> {
  const query = new URLSearchParams({ genre, n: String(n) });
  if (style) query.set("style", style);
  if (difficulty) query.set("difficulty", difficulty);
  if (not) query.set("not", not);
  const response = await fetch(`/api/puzzles/next?${query}`, { signal });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return ((await response.json()) as { id: string | null }).id;
}

/**
 * Fetches a page of the puzzles that the visitor solved, the latest first: those
 * that they solved before `before`, the `createdAt` of the last play on the page
 * in front of it. `more` says that there are others, further back. Rejects on an
 * HTTP or network error.
 */
export async function fetchSolved(
  before: number | null,
  signal?: AbortSignal,
): Promise<{ puzzles: SolvedPuzzle[]; more: boolean }> {
  const query = before === null ? "" : `?before=${before}`;
  const response = await fetch(`/api/me/puzzles${query}`, { signal });
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as { puzzles: SolvedPuzzle[]; more: boolean };
}

/** A completed play, as the API takes it. */
export interface FreeSubmission {
  timeMs: number;
  hintsUsed: number;
  checksUsed: number;
  /** The completed board, in the JSON shape of the engine's solution. */
  finalBoard: unknown;
}

/** What the API answers: the puzzle's id, and the play that stands. */
interface Answer {
  id: string;
  play: FreePlay;
}

/** Sends a completed play of a stored puzzle. */
export function submitFreePlay(id: string, play: FreeSubmission) {
  return postPlay<Answer>(`/api/puzzles/${id}/plays`, play);
}

/** Sends a puzzle that the visitor's browser made, with their play of it. */
export function submitNewPuzzle(
  puzzle: Kind & { genre: Genre; puzzle: unknown },
  play: FreeSubmission,
) {
  return postPlay<Answer>("/api/puzzles", { ...puzzle, ...play });
}
