import type { Hint } from "../engine/hint";
import type { ZebraLoopEngine } from "../engine/types";
import type { Marks } from "../state/types";
import type { Board, Puzzle, Solution } from "../types";
/** How far the player has come with a hint. */
export type HintStage = 
/** The engine is working. */
{
    stage: "asking";
}
/** It has no hint, or failed. */
 | {
    stage: "none";
}
/** A step, of which only the place is shown, and then all of it. */
 | {
    stage: "place" | "whole";
    hint: Hint;
};
export interface HintOptions {
    engine: ZebraLoopEngine;
    puzzle: Puzzle;
    solution: Solution;
    /** The marks on the board, with the stroke that a pointer is drawing. */
    marks: Marks;
    /** Whether the automatic crosses are shown, and the sides they are on. */
    autoCrosses: boolean;
    crossedOut: readonly number[];
}
export interface HintHelp {
    /** `null` while there is no hint for the board as it is. */
    current: (HintStage & {
        board: Board;
    }) | null;
    ask: () => void;
    /** Goes on from the place of a step to all of it, or back. */
    goTo: (stage: "place" | "whole") => void;
    close: () => void;
}
/**
 * Asks the engine for a hint and keeps it for as long as the board stays as it
 * was. An answer for a board that has changed meanwhile is dropped, and so is
 * one that comes after the player is gone.
 */
export declare function useHint({ engine, puzzle, solution, marks, autoCrosses, crossedOut, }: HintOptions): HintHelp;
