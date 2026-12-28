import { Grid, type Line } from "../grid";
import { type Puzzle } from "../types";
export declare const CELL = 100;
/** The tick that joins a count to its grid line, and the gap behind it. */
export declare const TICK = 25;
export declare const TICK_GAP = 5;
/**
 * How the counts are written. The larger a board is, the smaller its cells are
 * on the screen, and the larger the share of a cell that the counts take: they
 * are the clues, and have to be readable on a phone.
 */
export interface Labels {
    /** The font size of a count, and of the tally that joins it. */
    countFont: number;
    tallyFont: number;
    /**
     * Whether the tallies above the board stand over their counts, at this
     * height, and not beside them. They do where a count with its tally beside
     * it could run into the next one. `null` if they do not.
     */
    tallyRise: number | null;
}
/** The drawing of a board: its box, and its counts. */
export interface Drawing extends Labels {
    /** The room left of the board and above it. */
    left: number;
    top: number;
    /** The size of the whole drawing. */
    width: number;
    height: number;
}
/**
 * Lays out the drawing of a puzzle. It has the room for the widest that the
 * tallies can get from the start, so that the board does not move when they
 * come.
 */
export declare function layOut(puzzle: Puzzle): Drawing;
/**
 * A box round a count, with the tally that joins it if there is one: `drawn` is
 * what stands before its slash.
 */
export declare function countBox({ countFont, tallyFont, tallyRise }: Labels, { vertical, index }: Line, count: number, drawn: number): {
    x: number;
    y: number;
    width: number;
    height: number;
};
/**
 * The side nearest to a position, which is given in cells from the top left
 * corner of the board; `null` where there is none. The diagonals of a cell
 * split it into four triangles, and each belongs to the side it touches. With
 * `strict` the middle of a cell and the surroundings of the grid points belong
 * to no side.
 */
export declare function sideAt(grid: Grid, x: number, y: number, { strict }: {
    strict: boolean;
}): number | null;
/**
 * The grid line whose count a position is at, in cells from the top left corner
 * of the board; `null` where there is none. The room of a count reaches from
 * the edge of the drawing to the frame, and is a cell wide, or high, with the
 * grid line in its middle.
 */
export declare function countAt(puzzle: Puzzle, x: number, y: number): Line | null;
/** The square of a cell, or one inside of it that is `inset` away from it. */
export declare function cellBox(grid: Grid, cell: number, inset?: number): {
    x: number;
    y: number;
    width: number;
    height: number;
};
/** The part of a grid line from `from` to `to`, measured from the frame. */
export declare function along({ vertical, index }: Line, from: number, to: number): {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
};
/** The centre of a cell. */
export declare function cellCentre(grid: Grid, cell: number): [number, number];
/** The ends of the line across a side: the centres of its two cells. */
export declare function lineEnds(grid: Grid, side: number): {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
};
/** The middle of a side. */
export declare function sideCentre(grid: Grid, side: number): [number, number];
