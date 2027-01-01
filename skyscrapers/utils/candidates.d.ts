import type { BoardCell, GameState } from "../state/types";
/** The parts of a game that decide what its cells show. */
type Noted = Pick<GameState, "board" | "autoCandidates">;
/**
 * The board as its cells show it, for `<PuzzleGrid>`. Without automatic candidates that
 * is the board itself.
 */
export declare function shownBoard(state: Noted): BoardCell[][];
/** Why a number can neither be added to the notes of an empty cell nor taken out. */
export type NoteRefusal = 
/** Its row or column has the number, so no note brings it back. */
"ruled-out"
/** It is the only automatic candidate, and a cell keeps at least one. */
 | "last-candidate";
/** Why `toggledNotes` leaves the notes of an empty cell as they are, if it does. */
export declare function noteRefusal(state: Noted, row: number, col: number, value: number): NoteRefusal | null;
/**
 * The notes of an empty cell after a number is toggled there: one that the cell shows is
 * taken out, and another one is added, unless `noteRefusal` has a reason against it.
 */
export declare function toggledNotes(state: Noted, row: number, col: number, value: number): Set<number>;
/**
 * The notes of an empty cell once a hint has shown what is `left` for it. With automatic
 * candidates, a number that only its row or column rules out is not struck out by that.
 */
export declare function notesLeft(state: Noted, row: number, col: number, left: readonly number[]): Set<number>;
export {};
