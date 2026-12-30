import type { Board, Puzzle } from "../types";
/**
 * Where `<PuzzleApp>` keeps the game on the screen. `window.sessionStorage` and
 * `window.localStorage` are such places. Each method may throw.
 */
export type GameStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
/**
 * The marks that are kept for a puzzle. What is there may be anything that is
 * JSON: `initialBoard` of `<Player>` takes what it can from it.
 */
export declare function keptBoard(storage: GameStorage | undefined, puzzle: Puzzle): Board | undefined;
/**
 * Keeps the marks of a puzzle. For a board without marks nothing is kept, and
 * neither is anything if the storage refuses the marks: what it has from before
 * would bring an older board back.
 */
export declare function keepBoard(storage: GameStorage | undefined, puzzle: Puzzle, board: Board): void;
export declare function forgetBoard(storage: GameStorage | undefined, puzzle: Puzzle): void;
/** Whether the automatic crosses are on, which they are unless "off" is kept. */
export declare function keptAutoCrosses(storage: GameStorage | undefined): boolean;
export declare function keepAutoCrosses(storage: GameStorage | undefined, on: boolean): void;
