import type { GameAction, GameState, Puzzle } from "./types";
export interface GameOptions {
    /** Whether empty cells show automatic candidates from the start. `false` by default. */
    autoCandidates?: boolean | undefined;
}
export declare function createInitialState(puzzle: Puzzle, solution: number[][], { autoCandidates }?: GameOptions): GameState;
export declare function gameReducer(state: GameState, action: GameAction): GameState;
