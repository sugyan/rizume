import { useSyncExternalStore } from "react";

const COARSE = "(pointer: coarse)";

/** Whether the main pointer is a finger. */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    onPointerChange,
    () => window.matchMedia(COARSE).matches,
    () => false,
  );
}

function onPointerChange(onChange: () => void): () => void {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
