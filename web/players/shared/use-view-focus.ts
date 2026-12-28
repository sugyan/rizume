import { useCallback, useEffect, useRef, type RefObject } from "react";
import { focusedNear, focusPlayer } from "./dom";

/**
 * Takes the focus along when an app puts a puzzle in the place of the form, and back:
 * what had it goes away, and the keys of a player work only while it is in there. A
 * dialog of the app keeps it until it is closed, and so does what is outside of the app.
 *
 * Returns what to call before the view changes. A ring shows where the focus went only
 * after a key: to a finger or the mouse, or before anybody has pressed anything, it would
 * mean nothing.
 */
export function useViewFocus(
  /** The app, which can take the focus itself (`tabIndex={-1}`). */
  appRef: RefObject<HTMLElement | null>,
  /** What the app shows: the puzzle, or nothing in its place. */
  view: unknown,
  hasDialog: boolean,
): () => void {
  const dueRef = useRef(false);
  const usesKeysRef = useRef(false);
  useEffect(() => {
    const page = appRef.current?.ownerDocument;
    const note = ({ type }: Event) => {
      usesKeysRef.current = type === "keydown";
    };
    page?.addEventListener("keydown", note, true);
    page?.addEventListener("pointerdown", note, true);
    return () => {
      page?.removeEventListener("keydown", note, true);
      page?.removeEventListener("pointerdown", note, true);
    };
  }, [appRef]);

  useEffect(() => {
    const app = appRef.current;
    if (!app || !dueRef.current || hasDialog) return;
    dueRef.current = false;
    const focused = focusedNear(app);
    if (focused && focused !== document.body && !app.contains(focused)) return;
    if (focusPlayer(app, !usesKeysRef.current)) return;
    const choice = usesKeysRef.current
      ? app.querySelector<HTMLElement>("form input:checked")
      : null;
    (choice ?? app).focus({ preventScroll: true });
  }, [appRef, view, hasDialog]);

  return useCallback(() => {
    dueRef.current = true;
  }, []);
}
