import type { Board, Puzzle, Solution } from "../types";
import type { GameAction, GameState, Marks } from "./types";
/**
 * The game before the first move: with nothing marked, or with the marks of
 * `board` as far as they fit the puzzle. There is nothing to undo either way.
 */
export declare function createInitialState(puzzle: Puzzle, solution: Solution, board?: Board): GameState;
/**
 * The game after an action. An action that changes nothing gives `state`
 * itself, also a Check that finds what the last one found. A completed board
 * takes no marks until the loop is opened again by Undo or Reset.
 */
export declare function gameReducer(state: GameState, action: GameAction): GameState;
/** The sides whose marks the solution does not have. */
export declare function contradictions(marks: Marks, solution: Solution): number[];
