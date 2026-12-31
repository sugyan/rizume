import type { BoardCell } from "../state/types";
import type { HintResult } from "../engine/types";
/** The first part of a hint: what its technique goes by, and where to look. */
export declare function HintPlace({ hint: { step }, filledMemo, }: {
    hint: HintResult;
    /** Whether Hint has filled in memo marks for it. */
    filledMemo: boolean;
}): import("react").JSX.Element;
/** Its second part: why, and what follows for the cells. */
export declare function HintStep({ hint, board, }: {
    hint: HintResult;
    board: BoardCell[][];
}): import("react").JSX.Element;
