import type { BoardCursor, Refusal } from "../components/BoardView";
import { type Line } from "../grid";
import type { Marks } from "../state/types";
import { type Puzzle } from "../types";
import type { KeyOutcome } from "../utils/speech";
export interface BoardKeysOptions {
    puzzle: Puzzle;
    /** The marks on the board, with the stroke that a pointer is drawing. */
    marks: Marks;
    /** The cells of that stroke, see `useBoardInput`. */
    drawing: readonly number[];
    /** Whether the board takes no marks. The cursor still moves on it. */
    disabled: boolean;
    onStroke: (cells: readonly number[]) => void;
    onToggleCross: (side: number) => void;
    /** Called with what refused a line. */
    onRefused: (refusal: Refusal) => void;
    /**
     * Splits the count of a grid line by colour, or ends that, and says which;
     * `"refused"` if there is no count that can be split. `null` while the board
     * splits none: C is then no key of the board.
     */
    onSplit: ((line: Line) => "split" | "ended" | "refused") | null;
    /**
     * Called after each key that the board took, with what it did; `null` if the
     * status line says that.
     */
    onKey: (outcome: KeyOutcome | null) => void;
}
export interface BoardKeys extends Omit<BoardCursor, "describedBy"> {
    /** Puts the cursor on another cell. */
    moveTo: (cell: number) => void;
}
/**
 * Plays a board by key. The arrow keys move a cursor from cell to cell, also
 * over walls and black cells. With Shift the step is a stroke of two cells,
 * and the cursor stays where it is if a wall or a black cell refuses it. X
 * waits for an arrow key and toggles the cross on the side in that direction. C
 * waits for one as well, and splits the count of the grid line that the side in
 * that direction lies on, or ends that.
 *
 * Any other key ends the wait and then does what it always does. That goes for
 * Shift as well, which is pressed only for a line; an arrow key that finds the
 * board waiting is for the cross or the grid line, though Shift may still be
 * held from before.
 */
export declare function useBoardKeys({ puzzle, marks, drawing, disabled, onStroke, onToggleCross, onRefused, onSplit, onKey, }: BoardKeysOptions): BoardKeys;
