import type { Puzzle, Solution } from "../types";
/**
 * Puzzles with their solutions, as plain data for tests and demos. Each has
 * exactly one solution.
 */
export interface Fixture {
    puzzle: Puzzle;
    solution: Solution;
}
/** 6×6, easy: one wall and five line counts. */
export declare const tutorial6: Fixture;
/** 8×8, easy: three walls and ten line counts. */
export declare const easy8: Fixture;
/** 8×8, harder: two black cells and seven line counts, no wall. */
export declare const black8: Fixture;
/** 10×10, medium: thirteen walls and twelve line counts. */
export declare const medium10: Fixture;
