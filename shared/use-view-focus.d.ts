import { type RefObject } from "react";
/**
 * Takes the focus along when an app puts a puzzle in the place of the form, and back:
 * what had it goes away, and the keys of a player work only while it is in there. A
 * dialog of the app keeps it until it is closed, and so does what is outside of the app.
 *
 * Returns what to call before the view changes. A ring shows where the focus went only
 * after a key: to a finger or the mouse, or before anybody has pressed anything, it would
 * mean nothing.
 */
export declare function useViewFocus(
/** The app, which can take the focus itself (`tabIndex={-1}`). */
appRef: RefObject<HTMLElement | null>, 
/** What the app shows: the puzzle, or nothing in its place. */
view: unknown, hasDialog: boolean): () => void;
