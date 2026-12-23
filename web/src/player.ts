/**
 * A player as others see them, while they show their name (docs/design.md,
 * sections 6.7 and 8).
 */
import { apiError, type PublicPlay } from "./plays";

/** A player who shows others who they are. */
export interface Player {
  /** The id others know them by, on every leaderboard and in their page's path. */
  id: string;
  /** The login that names them, as `Identity` in account.ts has it. */
  provider: string;
  subject: string;
  handle: string | null;
}

/** `GET /api/players/{id}`: a player's latest plays, newest first. */
export interface PlayerRecords {
  player: Player;
  /** Whether others can watch the plays' replays. */
  showReplays: boolean;
  plays: PublicPlay[];
  streak: number;
}

/**
 * Fetches a player's records. Resolves to null when nobody shows theirs under
 * `id`, and rejects on any other HTTP or network error.
 */
export async function fetchPlayer(
  id: string,
  signal?: AbortSignal,
): Promise<PlayerRecords | null> {
  const response = await fetch(`/api/players/${id}`, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as PlayerRecords;
}
