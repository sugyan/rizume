import type { BoardCell } from "../state/types";
interface NumberPadProps {
    n: number;
    board: BoardCell[][];
    currentValue: number | null;
    currentCandidates: Set<number> | null;
    answerDisabled: boolean;
    memoDisabled: boolean;
    onAnswer: (value: number) => void;
    onClearAnswer: () => void;
    onToggleCandidate: (value: number) => void;
    onClearCandidates: () => void;
}
export declare function NumberPad({ n, board, currentValue, currentCandidates, answerDisabled, memoDisabled, onAnswer, onClearAnswer, onToggleCandidate, onClearCandidates, }: NumberPadProps): import("react").JSX.Element;
export {};
