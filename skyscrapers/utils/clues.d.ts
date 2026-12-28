import type { BoardCell, Puzzle } from "../state/types";
/**
 * How many buildings are visible looking along `heights` from its first
 * entry: each one taller than every building before it.
 */
export declare function countVisible(heights: readonly number[]): number;
/**
 * Every clue of a solved grid: how many buildings are visible looking into
 * each column from the top and from the bottom, and into each row from the
 * left and from the right. Counted as `Clues::from_solution` in
 * skyscrapers-core counts them.
 */
export declare function cluesFromSolution(solution: readonly (readonly number[])[]): Record<"top" | "bottom" | "left" | "right", number[]>;
type Side = keyof Puzzle["clues"];
/**
 * Which clues a board breaks. A clue is compared once its row or column holds
 * every number. One that is full but holds a number twice breaks the other
 * rule, and `validateBoard` marks it for that.
 */
export declare function brokenClues({ clues }: Puzzle, board: readonly (readonly BoardCell[])[]): Record<Side, boolean[]>;
export {};
