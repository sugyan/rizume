interface BoardCellProps {
    value: number | null;
    given: boolean;
    candidates: Set<number>;
    blocked?: Set<number>;
    selected: boolean;
    sameValue: boolean;
    sameCandidate: boolean;
    hasError: boolean;
    completed: boolean;
    celebrate: boolean;
    hintTarget?: boolean;
    hintLine?: boolean;
    row: number;
    col: number;
    n: number;
    onClick?: () => void;
    onFocus?: () => void;
    /** Whether Tab leads to it, of all cells. */
    tabStop?: boolean;
    /** What a screen reader calls it. Without it, it takes no focus. */
    label?: string | undefined;
}
export declare function BoardCell({ value, given, candidates, blocked, selected, sameValue, sameCandidate, hasError, completed, celebrate, hintTarget, hintLine, row, col, n, onClick, onFocus, tabStop, label, }: BoardCellProps): import("react").JSX.Element;
export {};
