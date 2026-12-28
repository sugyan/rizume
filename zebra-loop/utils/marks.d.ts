import type { Marks } from "../state/types";
import type { Board, Puzzle } from "../types";
/**
 * Per side, whether the puzzle itself closes it: it carries a wall, or belongs
 * to a black cell. Such a side takes no mark.
 */
export declare function closedSides(puzzle: Puzzle): boolean[];
/**
 * The marks that a board in the wire format holds, the reverse of `boardOf`.
 * Sides that the puzzle closes or that it does not have are left out, as they
 * take no mark. A board may come from a storage that holds anything: what is no
 * list of sides holds no mark.
 */
export declare function marksOf(puzzle: Puzzle, board: Board): Marks;
/** The marks in the wire format. */
export declare function boardOf(marks: Marks): Board;
