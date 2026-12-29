import type { Step, Technique } from "../engine/hint";
import type { Board, Puzzle } from "../types";
/** A position in which a technique has a step, for How to play. */
export interface Example {
    puzzle: Puzzle;
    board: Board;
    step: Step;
}
/**
 * One example per technique, with as few marks as show the point. The pictures
 * and the sentences are made from the reasons as those of a hint are.
 */
export declare const EXAMPLES: Record<Technique, Example>;
