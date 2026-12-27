import type { BoardCell } from "../state/types";
import type { HintResult } from "../engine/types";
/** Why Hint gave no step: a kind, so that the messages shown can tell it. */
export type HintProblem = 
/** An entry is wrong, so a step would be about a board that can't be solved. */
{
    kind: "mistakes";
}
/** The engine found no step. */
 | {
    kind: "none";
}
/** The engine failed, with its own message. */
 | {
    kind: "failed";
    message: string;
};
interface HintPanelProps {
    hint: HintResult | null;
    error: HintProblem | null;
    autoFilledMemo?: boolean;
    board: BoardCell[][];
    onApply: () => void;
    onClose: () => void;
}
export declare function HintPanel({ hint, error, autoFilledMemo, board, onApply, onClose, }: HintPanelProps): import("react").JSX.Element | null;
export {};
