import type { Difficulty, GenerateResult } from "./types";
/**
 * Transport-neutral JSON shape returned by Rust's `generate_puzzle`,
 * regardless of whether it crosses the WASM boundary (serde-wasm-bindgen)
 * or arrives as plain JSON (an IPC bridge, an HTTP API).
 *
 * `null | undefined` is accepted for optional fields because
 * serde-wasm-bindgen serializes `None` as `undefined`, while JSON carries it
 * as `null` (serde_json writes `None` that way, and `JSON.stringify` turns an
 * `undefined` array element into `null`).
 */
export interface PuzzleResult {
    puzzle: {
        board: {
            n: number;
            cells: (number | null | undefined)[][];
        };
        clues: {
            n: number;
            top: (number | null | undefined)[];
            bottom: (number | null | undefined)[];
            left: (number | null | undefined)[];
            right: (number | null | undefined)[];
        };
    };
    solution: {
        n: number;
        cells: number[][];
    };
    /**
     * The difficulty the solver rated the generated puzzle at. Absent/`undefined`
     * (serde-wasm-bindgen serializes `None` as `undefined`) or `null` (JSON)
     * when the puzzle is harder than the logic solver can rate.
     */
    difficulty?: Difficulty | null;
}
/** Convert a raw Rust-side puzzle result into the player's domain `Puzzle`. */
export declare function convertPuzzleResult(raw: PuzzleResult): GenerateResult;
