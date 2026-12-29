import type { BoardCell } from "../state/types";
interface NumberPadProps {
    n: number;
    board: BoardCell[][];
    currentValue: number | null;
    currentCandidates: Set<number> | null;
    answerDisabled: boolean;
    memoDisabled: boolean;
    /** Whether the number keys write memo marks, and not numbers. */
    keysWriteMemo: boolean;
    onAnswer: (value: number) => void;
    onClearAnswer: () => void;
    onToggleCandidate: (value: number) => void;
    onClearCandidates: () => void;
}
export declare function NumberPad({ n, board, currentValue, currentCandidates, answerDisabled, memoDisabled, keysWriteMemo, onAnswer, onClearAnswer, onToggleCandidate, onClearCandidates, }: NumberPadProps): import("react").JSX.Element;
export {};
