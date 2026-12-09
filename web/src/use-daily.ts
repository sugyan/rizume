import { useEffect, useState } from "react";
import { fetchDaily, type DailyResult } from "./daily";

export type DailyState = { status: "loading" } | DailyResult;

/** Loads a date's puzzles, or today's when `date` is null. */
export function useDaily(date: string | null): DailyState {
  const [state, setState] = useState<DailyState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchDaily(date, controller.signal).then(setState, (error: unknown) => {
      if (controller.signal.aborted) return;
      setState({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      });
    });
    return () => controller.abort();
  }, [date]);
  return state;
}

/** The current time in epoch ms, updated every `intervalMs`. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
