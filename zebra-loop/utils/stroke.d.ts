import type { Marks } from "../state/types";
import type { Puzzle } from "../types";
/**
 * The marks after a stroke through the centres of `cells`, from the `marks`
 * before it.
 *
 * A stroke that only runs along lines erases them. One that steps over any
 * side without a line draws: every side it steps over has a line in the end,
 * also in place of a cross, so that a line can be extended by starting
 * anywhere on it. Walls and the sides of black cells take no line and do not
 * count for either; the stroke carries on behind them. Cells that the board
 * does not have are passed over in the same way.
 *
 * Gives `marks` itself if the stroke changes nothing.
 */
export declare function strokeMarks(puzzle: Puzzle, marks: Marks, cells: readonly number[]): Marks;
