import { useSyncExternalStore } from "react";

/**
 * Whether the page is shown and has focus. A daily play's timer runs only
 * then (docs/design.md, 6.1).
 */
function isActive(): boolean {
  return document.visibilityState === "visible" && document.hasFocus();
}

function subscribe(listener: () => void): () => void {
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("focus", listener);
  window.addEventListener("blur", listener);
  return () => {
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("focus", listener);
    window.removeEventListener("blur", listener);
  };
}

/** Whether the page is shown and has focus. Re-renders when that changes. */
export function usePageActive(): boolean {
  return useSyncExternalStore(subscribe, isActive);
}
