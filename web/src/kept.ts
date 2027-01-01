/**
 * What a tab keeps from page to page, until it is closed: each page is its own
 * document (docs/design.md, section 3).
 */
import { useState } from "react";

/** What the tab kept under `key`, or null. */
export function kept(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    // Storage can be blocked, as in some private windows.
    return null;
  }
}

export function keep(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // As in `kept`: the next page then starts anew.
  }
}

/** A switch that the next page finds as this one left it. It starts as `first`. */
export function useKeptSwitch(
  key: string,
  first: boolean,
): [on: boolean, turn: (on: boolean) => void] {
  const [on, setOn] = useState(() => (kept(key) ?? String(first)) === "true");
  const turn = (on: boolean) => {
    setOn(on);
    keep(key, String(on));
  };
  return [on, turn];
}
