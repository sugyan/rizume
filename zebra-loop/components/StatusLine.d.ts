import { type ReactNode } from "react";
import type { SplitWords } from "../hints/words";
import type { Texts } from "../messages/types";
import type { GameState } from "../state/types";
import type { Derived } from "../utils/derive";
/**
 * What a control has just done and the status line has to say; `null` once the
 * player goes on.
 */
export type Notice = "reset" | "check" | "noHint" | null;
interface StatusLineProps {
    state: GameState;
    derived: Derived;
    notice: Notice;
    /** How the count of the grid line that is inspected splits by colour. */
    split: SplitWords | null;
    /** What stands beside "Solved!". */
    next: ReactNode;
    texts: Texts;
}
/**
 * What the player says about the board: how to draw, how a count splits by
 * colour, what a control has done, that the puzzle is solved. Where something is
 * red it says which rule is broken, in the place of the help or under the others.
 * Under that it says how to read the tally of a count, while the board or the
 * split shows one.
 *
 * It has the room for the longest of these from the start, `data-slot="room"`, so
 * that the board above it keeps its size and nothing under it moves. Only what
 * Check or the split says over something red can need more, and then what is under
 * it moves, but not the board: `useRestHeight` leaves out what is over the room.
 * "Solved!" has that room for itself and what is beside it. It is mostly not
 * full, so what comes next may be a little nearer than the gap that there is
 * otherwise: on a small phone that height is the board's.
 */
export declare function StatusLine({ state, derived, notice, split, next, texts, }: StatusLineProps): import("react").JSX.Element;
export {};
