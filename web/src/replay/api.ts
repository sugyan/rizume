/**
 * The replay of a play, as the API serves it (docs/design.md, sections 6.3 and
 * 8).
 */
import type { Player } from "../player";
import { apiError, type PublicPlay } from "../plays";

/** `GET /api/plays/{id}/replay`. */
export interface Replay {
  play: PublicPlay;
  /** Who played, or null for Anonymous. */
  player: Player | null;
  /** Whether the play is the visitor's own. */
  mine: boolean;
  /** Whether the visitor has solved the puzzle. */
  solved: boolean;
  /** The play's move log, in its stored form (log.ts). */
  log: unknown;
}

export type ReplayResult =
  | { status: "ok"; replay: Replay }
  /** The puzzle's day isn't over, and the visitor hasn't solved it. */
  | { status: "unsolved" }
  /** There is no such play, or its player keeps their replays to themselves. */
  | { status: "not-found" }
  | { status: "error"; message: string };

/**
 * Fetches the replay of the play `id`. Never throws for an HTTP error; a
 * network error or an abort rejects as `fetch` does.
 */
export async function fetchReplay(
  id: string,
  signal?: AbortSignal,
): Promise<ReplayResult> {
  const response = await fetch(`/api/plays/${id}/replay`, { signal });
  if (response.ok) {
    return { status: "ok", replay: (await response.json()) as Replay };
  }
  if (response.status === 404) return { status: "not-found" };
  const { code, message } = await apiError(response);
  return code === "not_solved"
    ? { status: "unsolved" }
    : { status: "error", message };
}
