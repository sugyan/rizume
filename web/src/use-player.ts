import { useEffect, useState } from "react";
import { fetchPlayer, type PlayerRecords } from "./player";

export type PlayerState =
  | { status: "loading" }
  /** `records` is null when nobody shows their records under the id. */
  | { status: "ok"; records: PlayerRecords | null }
  | { status: "error"; message: string };

/** Loads the records of the player that others know by `id`. */
export function usePlayer(id: string): PlayerState {
  const [state, setState] = useState<PlayerState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchPlayer(id, controller.signal).then(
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
  }, [id]);
  return state;
}
