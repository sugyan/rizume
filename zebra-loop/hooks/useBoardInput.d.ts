import type { BoardHandlers, Refusal } from "../components/BoardView";
import { type Line } from "../grid";
import { type Puzzle } from "../types";
export interface BoardInputOptions {
    puzzle: Puzzle;
    /** Whether the board takes no input. */
    disabled: boolean;
    /** Called with the cells of a stroke when it ends. */
    onStroke: (cells: readonly number[]) => void;
    /** Called for a tap on a side, and with `overLine` for a right-click. */
    onToggleCross: (side: number, overLine: boolean) => void;
    /** Called for a tap on a count, with its grid line. It marks nothing. */
    onTapCount: (line: Line) => void;
    /** Called with the cell in which a stroke, a tap or a right-click ended. */
    onEnd: (cell: number) => void;
    /**
     * Whether a stroke through `cells` would complete the loop. It then ends on
     * the spot, so that nothing the pointer does after that can spoil the loop.
     */
    completes: (cells: readonly number[]) => boolean;
}
export interface BoardInput {
    /** What the board has to listen to. */
    handlers: BoardHandlers;
    /** The cells of the stroke that is being drawn; empty while there is none. */
    cells: readonly number[];
    /** What is lit because it refused the stroke. */
    refused: readonly Refusal[];
    /** Lights up what refused a step, for a moment. */
    refuse: (refusal: Refusal) => void;
    /**
     * Reports what the stroke in progress has done so far as a stroke of its
     * own. The stroke goes on from where it is. To be called before anything
     * else changes the marks.
     */
    settle: () => void;
}
/**
 * Turns what a pointer does on a board into strokes and taps. One pointer
 * draws at a time, and any other is ignored until it is up. Two fingers do not
 * draw: the browser zooms the page with them, so the second one ends the stroke
 * of the first as it is, and nothing starts until one finger is alone again.
 *
 * A stroke can be taken back as it is drawn: a step back into the cell before
 * the last one takes the last step off its path. A step into an earlier cell
 * of the path is a step like any other, so that one stroke can close a loop.
 *
 * The counts stand around the board, where a stroke may start as well. A press
 * on one is a tap on it if it ends there too and has stepped into no other cell.
 */
export declare function useBoardInput({ puzzle, disabled, onStroke, onToggleCross, onTapCount, onEnd, completes, }: BoardInputOptions): BoardInput;
/**
 * What refuses a step between two neighbouring cells: the wall between them,
 * or the black one of the two; `null` if the step can have a line.
 */
export declare function refusalOf(puzzle: Puzzle, from: number, to: number): Refusal | null;
