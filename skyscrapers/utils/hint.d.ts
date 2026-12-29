import type { CluePosition, HintResult, Line } from "../engine/types";
import type { BoardCell } from "../state/types";
/** What the board marks for a hint. */
export interface HintMarks {
    cells: [number, number][];
    lines: Line[];
    clues: CluePosition[];
}
/** The place where a hint says to look, which gives nothing away of what follows. */
export declare function hintPlace(hint: HintResult): HintMarks;
/** All that a hint is about, once it has said it. */
export declare function hintWhole(hint: HintResult): HintMarks;
/** Cells that the hint reasoning touches, gathered from actions + reason. */
export declare function relevantCells(hint: HintResult): [number, number][];
/** Lines (rows/cols) the hint references. */
export declare function relevantLines(hint: HintResult): Line[];
/** Clue positions the hint references. */
export declare function relevantClues(hint: HintResult): CluePosition[];
export interface CellCandidateDiff {
    row: number;
    col: number;
    expected: number[];
    /** Candidates user has but the solver does not — should be removed. */
    extra: number[];
    /** Candidates the solver has but the user does not — should be added. */
    missing: number[];
    userEmpty: boolean;
    /** True iff the cell is already confirmed in the user's board. */
    confirmed: boolean;
}
/** Compute the per-cell candidate diff for cells the hint touches. */
export declare function candidateDiffs(hint: HintResult, board: BoardCell[][]): CellCandidateDiff[];
export declare function hasCandidateMismatch(diffs: CellCandidateDiff[]): boolean;
