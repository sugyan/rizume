import { useEffect, useState } from "react";
import { fetchMyDay, type MyDay } from "./plays";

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
