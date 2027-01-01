import { useEffect, useState } from "react";
import { fetchLeaderboard, type Leaderboard } from "./leaderboard";

export type LeaderboardState =
  | { status: "loading" }
  | { status: "ok"; leaderboard: Leaderboard }
  | { status: "error"; message: string };

/**
 * Loads the leaderboard at a path of the API, and again when `version` changes,
 * such as when the visitor's play was saved. A puzzle that isn't stored yet has
 * no path, and its leaderboard shows as loading.
 */
export function useLeaderboard(
  path: string | null,
  version: string | null,
): LeaderboardState {
  const key = JSON.stringify([path, version]);
  const [state, setState] = useState<{
    key: string;
    state: LeaderboardState;
  } | null>(null);
  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    fetchLeaderboard(path, controller.signal).then(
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
  }, [key, path]);
  // Another puzzle or version shows as loading until its own answer arrives.
  return state?.key === key ? state.state : { status: "loading" };
}
