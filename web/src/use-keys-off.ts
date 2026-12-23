import { useEffect } from "react";

/**
 * Keeps keys from the board while a dialog is in front of it. A player that
 * listens for keys on the window, as Skyscrapers' does, gets them wherever the
 * focus is, and takes some, such as Tab and Space, away from the dialog.
 */
export function useKeysOff(off: boolean): void {
  useEffect(() => {
    if (!off) return;
    const stop = (event: KeyboardEvent) => event.stopPropagation();
    window.addEventListener("keydown", stop, { capture: true });
    return () => window.removeEventListener("keydown", stop, { capture: true });
  }, [off]);
}
