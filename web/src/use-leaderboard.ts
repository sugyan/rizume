import { useEffect, useState } from "react";
import { fetchLeaderboard, type Leaderboard } from "./leaderboard";

export type LeaderboardState =
  | { status: "loading" }
  | { status: "ok"; leaderboard: Leaderboard }
  | { status: "error"; message: string };

/**
 * Loads a puzzle's leaderboard, and again when `version` changes, such as
 * when the visitor's play was saved.
 */
export function useLeaderboard(
  genre: string,
  date: string,
  tier: string,
  version: string | null,
): LeaderboardState {
  const key = JSON.stringify([genre, date, tier, version]);
  const [state, setState] = useState<{
    key: string;
    state: LeaderboardState;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchLeaderboard(genre, date, tier, controller.signal).then(
      (leaderboard) => setState({ key, state: { status: "ok", leaderboard } }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          key,
          state: {
            status: "error",
            message: error instanceof Error ? error.message : String(error),
          },
        });
      },
    );
    return () => controller.abort();
  }, [key, genre, date, tier]);
  // Another puzzle or version shows as loading until its own answer arrives.
  return state?.key === key ? state.state : { status: "loading" };
}
