import type { GameAction, GameState, Puzzle } from "./types";
export declare function createInitialState(puzzle: Puzzle, solution: number[][]): GameState;
export declare function gameReducer(state: GameState, action: GameAction): GameState;
