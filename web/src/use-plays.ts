import { useEffect, useState } from "react";
import {
  fetchMyDay,
  fetchMyPlays,
  fetchMyRecords,
  type DateRange,
  type MyDay,
  type MyPlays,
  type Records,
} from "./plays";

export type MyDayState =
  | { status: "loading" }
  | { status: "ok"; myDay: MyDay }
  | { status: "error"; message: string };

/** Loads the visitor's plays of a date's puzzles, and their streak. */
export function useMyDay(date: string): MyDayState {
  const [state, setState] = useState<{
    date: string;
    state: MyDayState;
  } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetchMyDay(date, controller.signal).then(
      (myDay) => setState({ date, state: { status: "ok", myDay } }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          date,
          state: {
            status: "error",
            message: error instanceof Error ? error.message : String(error),
          },
        });
      },
    );
    return () => controller.abort();
  }, [date]);
  // A new date shows as loading until its own answer arrives.
  return state?.date === date ? state.state : { status: "loading" };
}

export type MyPlaysState =
  | { status: "loading" }
  | { status: "ok"; myPlays: MyPlays }
  | { status: "error"; message: string };

/**
 * Loads the visitor's latest plays, or all their plays of the puzzles of
 * `dates`, and their streak, once per page.
 */
export function useMyPlays(dates?: DateRange): MyPlaysState {
  const [state, setState] = useState<MyPlaysState>({ status: "loading" });
  const from = dates?.from;
  const to = dates?.to;
  useEffect(() => {
    const controller = new AbortController();
    const range = from && to ? { from, to } : null;
    fetchMyPlays(range, controller.signal).then(
      (myPlays) => setState({ status: "ok", myPlays }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      },
    );
    return () => controller.abort();
  }, [from, to]);
  return state;
}

export type MyRecordsState =
  | { status: "loading" }
  | { status: "ok"; records: Records }
  | { status: "error"; message: string };

/** Loads the visitor's records, once per page. */
export function useMyRecords(): MyRecordsState {
  const [state, setState] = useState<MyRecordsState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchMyRecords(controller.signal).then(
      (records) => setState({ status: "ok", records }),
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
