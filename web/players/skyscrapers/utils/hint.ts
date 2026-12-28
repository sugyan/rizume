import type {
  CluePosition,
  HintReason,
  HintResult,
  Line,
} from "../engine/types";
import type { BoardCell } from "../state/types";

/** What the board marks for a hint. */
export interface HintMarks {
  cells: [number, number][];
  lines: Line[];
  clues: CluePosition[];
}

/** The place where a hint says to look, which gives nothing away of what follows. */
export function hintPlace(hint: HintResult): HintMarks {
  const { reason } = hint.step;
  return {
    cells: placeCells(reason),
    // The lines across tell where the value of a fish can go in its own.
    lines:
      reason.kind === "fish-pattern" ? reason.base_lines : relevantLines(hint),
    clues: relevantClues(hint),
  };
}

/** All that a hint is about, once it has said it. */
export function hintWhole(hint: HintResult): HintMarks {
  return {
    cells: relevantCells(hint),
    lines: relevantLines(hint),
    clues: relevantClues(hint),
  };
}

/** The cells where the reasoning begins, for one that is not about a whole line. */
function placeCells(reason: HintReason): [number, number][] {
  switch (reason.kind) {
    case "single-candidate":
      return [[reason.row, reason.col]];
    case "xy-chain-elimination":
      return reason.chain;
    case "als-xz-elimination":
      return [...reason.als_a, ...reason.als_b];
    case "forcing-chain-elimination":
      return [reason.assumed_cell];
    default:
      return [];
  }
}

/** Cells that the hint reasoning touches, gathered from actions + reason. */
export function relevantCells(hint: HintResult): [number, number][] {
  const { actions, reason } = hint.step;
  const cells: [number, number][] = [
    ...actions.map(({ row, col }): [number, number] => [row, col]),
    ...(reason.kind === "set-in-line" ? reason.cells : placeCells(reason)),
  ];
  const byName = new Map(cells.map((cell) => [cell.join(), cell]));
  return [...byName.values()];
}

/** Lines (rows/cols) the hint references. */
export function relevantLines(hint: HintResult): Line[] {
  const reason = hint.step.reason;
  switch (reason.kind) {
    case "unique-in-line":
    case "set-in-line":
    case "permutation-elimination":
    case "dual-clue-permutation-elimination":
    case "visibility-forcing":
      return [reason.line];
    case "fish-pattern":
      return [...reason.base_lines, ...reason.cover_lines];
    case "initial-clue-constraint":
      return [lineOf(reason.clue)];
    default:
      return [];
  }
}

/** The row or column that a clue is about. */
function lineOf(clue: CluePosition): Line {
  if ("top" in clue) return { col: clue.top };
  if ("bottom" in clue) return { col: clue.bottom };
  if ("left" in clue) return { row: clue.left };
  return { row: clue.right };
}

/** Clue positions the hint references. */
export function relevantClues(hint: HintResult): CluePosition[] {
  const reason = hint.step.reason;
  switch (reason.kind) {
    case "permutation-elimination":
    case "visibility-forcing":
    case "initial-clue-constraint":
      return [reason.clue];
    case "dual-clue-permutation-elimination":
      return [reason.clue_a, reason.clue_b];
    default:
      return [];
  }
}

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
export function candidateDiffs(
  hint: HintResult,
  board: BoardCell[][],
): CellCandidateDiff[] {
  return relevantCells(hint).map(([r, c]) => {
    const expected = hint.candidates[r][c];
    const cell = board[r][c];
    const userSet = cell.candidates;
    const expectedSet = new Set(expected);
    const extra = [...userSet].filter((v) => !expectedSet.has(v)).sort();
    const missing = expected.filter((v) => !userSet.has(v));
    return {
      row: r,
      col: c,
      expected,
      extra,
      missing,
      userEmpty: userSet.size === 0 && cell.value === null,
      confirmed: cell.value !== null,
    };
  });
}

export function hasCandidateMismatch(diffs: CellCandidateDiff[]): boolean {
  return diffs.some(
    (d) => !d.confirmed && (d.extra.length > 0 || d.missing.length > 0),
  );
}
