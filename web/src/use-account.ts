import { useEffect, useSyncExternalStore } from "react";
import { fetchMe, saveShowName, saveShowReplays, type Me } from "./account";
import { createStore } from "./store";

export type MeState =
  { status: "loading" } | { status: "ok"; me: Me } | { status: "error" };

/** One answer for the page: its header asks, and so do parts below it. */
const store = createStore<MeState>({ status: "loading" });
let asked = false;

function load(): void {
  fetchMe().then(
    (me) => store.set({ status: "ok", me }),
    () => {
      // An earlier answer is better than none.
      if (store.get().status === "loading") store.set({ status: "error" });
    },
  );
}

/**
 * Loads who the visitor is, once per page, and again when the Back button
 * brings back a page that the browser kept as it was: they may have changed a
 * setting or logged out since.
 */
export function useMe(): MeState {
  useEffect(() => {
    if (asked) return;
    asked = true;
    load();
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) load();
    });
  }, []);
  return useSyncExternalStore(store.subscribe, store.get);
}

/** Lets the page know what changed about the visitor. */
function update(change: Partial<Me>): void {
  const state = store.get();
  if (state.status !== "ok") return;
  store.set({ status: "ok", me: { ...state.me, ...change } });
}

/**
 * Shows the visitor's name and icon to others from now on, or hides them, and
 * lets the page know. Rejects as `saveShowName` does.
 */
export async function pickShowName(showName: boolean): Promise<void> {
  update(await saveShowName(showName));
}

/**
 * Lets others watch the visitor's replays from now on, or keeps them to the
 * visitor, and lets the page know. Rejects as `saveShowReplays` does.
 */
export async function pickShowReplays(showReplays: boolean): Promise<void> {
  update(await saveShowReplays(showReplays));
}
