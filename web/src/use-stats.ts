import { useEffect, useState } from "react";
import { fetchStats, type Stats } from "./stats";

export type StatsState =
  | { status: "loading" }
  /** `stats` is null for a visitor who may not see them. */
  | { status: "ok"; stats: Stats | null }
  | { status: "error"; message: string };

/** Loads how many people play. */
export function useStats(): StatsState {
  const [state, setState] = useState<StatsState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchStats(controller.signal).then(
      (stats) => setState({ status: "ok", stats }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      },
    );
    return () => controller.abort();
  }, []);
  return state;
}
