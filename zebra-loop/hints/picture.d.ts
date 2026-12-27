import type { Hint, Reason } from "../engine/hint";
import { Grid, type Line } from "../grid";
import { type Board, type Puzzle } from "../types";
/** A mark that is not on the board, drawn in the colour of a hint. */
export interface GhostMark {
    side: number;
    mark: "line" | "cross";
    /** One character that stands on it. */
    label?: string;
    /**
     * Whether it only follows from an assumption, or is one, and is not proposed.
     * It is thin then, and a line is dashed.
     */
    trial?: boolean;
}
/** What a board lights up to point at something. */
export interface Highlight {
    /** Cells with a tint. */
    cells?: readonly number[];
    /** Whether the tint tells the dark cells from the light ones. */
    byColour?: boolean;
    /** Cells with one frame round all of them. */
    framed?: readonly number[];
    /** Sides at which the frame is open. */
    gaps?: readonly number[];
    /** Whole grid lines, with their numbers. */
    lines?: readonly Line[];
    /** Single sides, with a glow along them: places on a grid line. */
    sides?: readonly number[];
    /** Single sides, with a round glow at their middle. */
    spots?: readonly number[];
    /** Sides with a line that counts, which has a halo where it crosses them. */
    crossings?: readonly number[];
    /**
     * A path from cell to cell under the lines. Each of its two ends has a disc
     * behind it; a path that ends where it began has none.
     */
    chain?: readonly number[];
    ghosts?: readonly GhostMark[];
    /**
     * Whether the cells, the frame, the grid lines with their numbers and the chain
     * are where a rule breaks, and not where to look. They are red then.
     */
    broken?: boolean;
}
/**
 * The full picture of a hint: what it rests on, and the marks that it offers as
 * ghosts. The ghosts of a what-if are trials: the mark of the assumption, `?`, and
 * those that follow from it, by the number of the round. What it lights besides is
 * where they break a rule in the end. `board` holds the marks that the hint was
 * given for.
 */
export declare function hintPicture(hint: Hint, puzzle: Puzzle, board: Board): Highlight;
/**
 * The place that a step is at, without what follows there. Only a what-if has a
 * ghost already: what it assumes is no secret, and shows which way the line goes
 * that is tried.
 */
export declare function stepPlace(reason: Reason, puzzle: Puzzle): Highlight;
/**
 * The outline of some cells: the pieces of their borders that no two of them
 * share, each as the points at its ends. The sides in `gaps` are left out.
 */
export declare function outlineOf(grid: Grid, cells: readonly number[], gaps?: readonly number[]): [from: number, to: number][];
