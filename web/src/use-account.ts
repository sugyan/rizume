import { useEffect, useState } from "react";
import { fetchMe, type Me } from "./account";

export type MeState =
  { status: "loading" } | { status: "ok"; me: Me } | { status: "error" };

/** Loads who the visitor is, once per page. */
export function useMe(): MeState {
  const [state, setState] = useState<MeState>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal).then(
      (me) => setState({ status: "ok", me }),
      () => {
        if (!controller.signal.aborted) setState({ status: "error" });
      },
    );
    return () => controller.abort();
  }, []);
  return state;
}
