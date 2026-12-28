import { type Puzzle } from "../types";
/** Why a text is not the compact form of a puzzle. */
export type PuzzleTextErrorKind = 
/** It does not start with the known version `z1.`. */
"version"
/** It does not have five parts between its dots. */
 | "parts"
/** The second part is no board size, in plain decimal. */
 | "size"
/** A field has a character that is no digit of base64url. */
 | "base64"
/** A field is not as long as the size asks for. */
 | "length"
/** A bit after the end of the data of a field is set. */
 | "unused-bits"
/** Five bits stand for a count that is larger than the board size. */
 | "count-code";
/**
 * What `decodePuzzle` throws. The `message` says in English what was expected;
 * `kind` is for a host that has words of its own.
 */
export declare class PuzzleTextError extends Error {
    readonly kind: PuzzleTextErrorKind;
    constructor(kind: PuzzleTextErrorKind, message: string);
}
/** The compact form of a valid puzzle. Every puzzle has exactly one. */
export declare function encodePuzzle(puzzle: Puzzle): string;
/**
 * Reads what `encodePuzzle` writes, and nothing else: any other text throws a
 * `PuzzleTextError`. Whether the puzzle has exactly one solution is not
 * checked.
 */
export declare function decodePuzzle(text: string): Puzzle;
