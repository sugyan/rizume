import { useEffect, useState } from "react";
import { fetchPastDays, type PastDays } from "./archive";

export type PastDaysState =
  | { status: "loading" }
  | { status: "ok"; pastDays: PastDays }
  | { status: "error"; message: string };

/**
 * Loads the page of the archive that starts at the date `to`, or the newest
 * when `to` is null.
 */
export function usePastDays(to: string | null): PastDaysState {
  const [state, setState] = useState<PastDaysState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchPastDays(to, controller.signal).then(
      (pastDays) => setState({ status: "ok", pastDays }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      },
    );
    return () => controller.abort();
  }, [to]);
  return state;
}
