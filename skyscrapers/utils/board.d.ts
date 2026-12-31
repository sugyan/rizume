import type { BoardCell } from "../state/types";
export declare function computeRowColValues(board: BoardCell[][]): {
    rowVals: Set<number>[];
    colVals: Set<number>[];
};
/**
 * Returns a new board where every empty, non-given cell with no pencil marks
 * has its candidate set populated to all values not present in the cell's row
 * or column. Cells that already have any candidates are left untouched.
 *
 * If nothing changes, the original `board` reference is returned. Otherwise a
 * fresh outer array is returned, but unchanged cells are reused by reference
 * (structural sharing) — callers should treat the board as immutable and
 * never mutate cells in place.
 */
export declare function withAllCandidatesFilled(board: BoardCell[][]): BoardCell[][];
/**
 * Whether two boards of the same puzzle hold the same values and pencil
 * marks, whether or not they are the same objects.
 */
export declare function boardsEqual(a: BoardCell[][], b: BoardCell[][]): boolean;
export declare function blockedValuesAt(board: BoardCell[][], row: number, col: number): Set<number>;
