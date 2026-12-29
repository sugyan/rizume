import type { Hint, Reason, Step } from "../engine/hint";
import type { HintTexts, Messages } from "../messages/types";
import { type Board, type Puzzle } from "../types";
import type { ColourSplit, Kind } from "../utils/colour-split";
/** What a hint says. */
export interface HintWords {
    /** What it is called: the name of the technique, for a step. */
    name: string;
    /** Where to look, without what follows there. Only a step has one. */
    pointer: string | null;
    /** All of it: what is counted, and what follows. */
    sentence: string;
}
/**
 * Puts a hint into words. `board` holds the marks that the hint was given for,
 * and `puzzle` is the one that they are on.
 */
export declare function hintWords(hint: Hint, puzzle: Puzzle, board: Board, texts: HintTexts): HintWords;
/** Where to look for a step. It says nothing of what follows there. */
export declare function pointerText(reason: Reason, puzzle: Puzzle, texts: HintTexts): string;
/** Why a step holds and what it marks, with the numbers of its reason. */
export declare function sentenceText({ reason, marks }: Step, puzzle: Puzzle, board: Board, texts: HintTexts): string;
/** How the crossings of a grid line split by colour, in words. */
export interface SplitWords {
    /** Names the grid line, with the name that a hint gives it. */
    lead: string;
    /**
     * The kind `dark` and then the kind `light`: what stands before its tally,
     * and the tally, the lines that are drawn of those that there are.
     */
    kinds: readonly {
        kind: Kind;
        label: string;
        tally: string;
    }[];
}
/** How the crossings of a grid line split by colour, for the status line. */
export declare function splitWords(split: ColourSplit, texts: Messages): SplitWords;
