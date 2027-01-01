/*
 * What an empty cell can still take.
 *
 * - Its *marks*, `BoardCell.candidates`, are what the player and the accepted hints
 *   have written there. Undo and Redo bring them back.
 * - *Automatic candidates*, `GameState.autoCandidates`, is a switch. While it is on, an
 *   empty cell shows its marks, or every number if it has none, without the numbers of
 *   its row and column. The marks stay as they are, so a number that was only ruled out
 *   comes back when the cell that ruled it out is emptied.
 *
 * The clues play no part in it: what follows from them is for the player to find.
 */
import type { BoardCell, GameState } from "../state/types";
import { blockedValuesAt } from "./board";

/** The parts of a game that decide what its cells show. */
type Marked = Pick<GameState, "board" | "autoCandidates">;

/** The marks of a cell, or every number if it has none. */
function held({ board }: Marked, row: number, col: number): Set<number> {
  const { candidates } = board[row][col];
  return candidates.size > 0 ? candidates : new Set(board.map((_, i) => i + 1));
}

/** What an empty cell shows with automatic candidates. */
function candidatesAt(state: Marked, row: number, col: number): Set<number> {
  const blocked = blockedValuesAt(state.board, row, col);
  return new Set([...held(state, row, col)].filter((v) => !blocked.has(v)));
}

/**
 * The board as its cells show it, for `<PuzzleGrid>`. Without automatic candidates that
 * is the board itself.
 */
export function shownBoard(state: Marked): BoardCell[][] {
  if (!state.autoCandidates) return state.board;
  return state.board.map((row, r) =>
    row.map((cell, c) =>
      cell.value === null
        ? { ...cell, candidates: candidatesAt(state, r, c) }
        : cell,
    ),
  );
}

/** Why a number can neither be added to the marks of an empty cell nor taken out. */
export type MarkRefusal =
  /** Its row or column has the number, so no mark brings it back. */
  | "ruled-out"
  /** It is the only automatic candidate, and a cell keeps at least one. */
  | "last-candidate";

/** Why `toggledMarks` leaves the marks of an empty cell as they are, if it does. */
export function markRefusal(
  state: Marked,
  row: number,
  col: number,
  value: number,
): MarkRefusal | null {
  if (!state.autoCandidates) return null;
  if (blockedValuesAt(state.board, row, col).has(value)) return "ruled-out";
  const shown = candidatesAt(state, row, col);
  return shown.size === 1 && shown.has(value) ? "last-candidate" : null;
}

/**
 * Marks to keep with automatic candidates. Those of every number strike out none and are
 * kept as no marks, so that the cell is as it was before, also when the switch goes off.
 */
function kept(marks: Set<number>, { board }: Marked): Set<number> {
  return marks.size === board.length ? new Set() : marks;
}

/**
 * The marks of an empty cell after a number is toggled there: one that the cell shows is
 * taken out, and another one is added, unless `markRefusal` has a reason against it.
 */
export function toggledMarks(
  state: Marked,
  row: number,
  col: number,
  value: number,
): Set<number> {
  const { candidates } = state.board[row][col];
  if (markRefusal(state, row, col, value) !== null) return candidates;
  const marks = new Set(
    state.autoCandidates ? held(state, row, col) : candidates,
  );
  if (!marks.delete(value)) marks.add(value);
  return state.autoCandidates ? kept(marks, state) : marks;
}

/**
 * The marks of an empty cell once a hint has shown what is `left` for it. With automatic
 * candidates, a number that only its row or column rules out is not struck out by that.
 */
export function marksLeft(
  state: Marked,
  row: number,
  col: number,
  left: readonly number[],
): Set<number> {
  const marks = new Set(left);
  if (!state.autoCandidates) return marks;
  const blocked = blockedValuesAt(state.board, row, col);
  for (const v of held(state, row, col)) if (blocked.has(v)) marks.add(v);
  return kept(marks, state);
}
