import type { BoardCell } from "../state/types";
import type { HintResult } from "../engine/types";
/** The first part of a hint: what its technique goes by, and where to look. */
export declare function HintPlace({ hint: { step } }: {
    hint: HintResult;
}): import("react").JSX.Element;
/** Its second part: why, and what follows for the cells. */
export declare function HintStep({ hint, board, }: {
    hint: HintResult;
    /** With the candidates that the hint went by. */
    board: BoardCell[][];
}): import("react").JSX.Element;
