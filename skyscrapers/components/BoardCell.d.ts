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
}
export declare function BoardCell({ value, given, candidates, blocked, selected, sameValue, sameCandidate, hasError, completed, celebrate, hintTarget, hintLine, row, col, n, onClick, }: BoardCellProps): import("react").JSX.Element;
export {};
