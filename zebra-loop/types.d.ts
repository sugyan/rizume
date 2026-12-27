import type { Line } from "./grid";
/** A puzzle: the black cells, the walls and the line counts of a board. */
export interface Puzzle {
    n: number;
    /** The ids of the black cells, ascending. */
    black: number[];
    /** The ids of the sides that carry a wall, ascending. */
    walls: number[];
    /**
     * Per vertical grid line, from index 1 to `n - 1`, how many times the loop
     * crosses it; `null` where the puzzle does not tell.
     */
    vertical: (number | null)[];
    /** The same per horizontal grid line. */
    horizontal: (number | null)[];
}
/** A closed loop on a board of size `n`. */
export interface Solution {
    n: number;
    /** The ids of the sides that the loop crosses, ascending. */
    lines: number[];
}
/**
 * What a player has marked. The sides that the puzzle itself closes, those of
 * walls and black cells, are not listed.
 */
export interface Board {
    /** The ids of the sides that a line crosses. */
    lines: number[];
    /** The ids of the sides that are crossed out. */
    crosses: number[];
}
/** The difficulties, from the lowest to the highest. */
export declare const DIFFICULTIES: readonly ["easy", "medium", "hard", "expert", "master"];
export type Difficulty = (typeof DIFFICULTIES)[number];
/**
 * The help that a host allows: Check and Hint, only Check, or none. A number is
 * split by colour only with `"hint"`.
 */
export type Assist = "none" | "check" | "hint";
/** The board sizes that `<PuzzleApp>` offers. */
export declare const PUZZLE_SIZES: readonly [6, 7, 8, 9, 10];
/**
 * The difficulty that a URL or a stored setting names, in any case;
 * `undefined` if it is missing or names none.
 */
export declare function normalizeDifficultyParam(raw: string | undefined | null): Difficulty | undefined;
export declare function isBlack(puzzle: Puzzle, cell: number): boolean;
/** Whether a side carries a wall. The sides of a black cell need not. */
export declare function hasWall(puzzle: Puzzle, side: number): boolean;
/** The count of a grid line; `null` if it has none. */
export declare function countOf(puzzle: Puzzle, { vertical, index }: Line): number | null;
