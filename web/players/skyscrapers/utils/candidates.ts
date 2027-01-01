/*
 * What an empty cell can still take.
 *
 * - Its *notes*, `BoardCell.candidates`, are what the player and the accepted hints
 *   have written there. Undo and Redo bring them back.
 * - *Automatic candidates*, `GameState.autoCandidates`, is a switch. While it is on, an
 *   empty cell shows its notes, or every number if it has none, without the numbers of
 *   its row and column. The notes stay as they are, so a number that was only ruled out
 *   comes back when the cell that ruled it out is emptied.
 *
 * The clues play no part in it: what follows from them is for the player to find.
 */
import type { BoardCell, GameState } from "../state/types";
import { blockedValuesAt } from "./board";

/** The parts of a game that decide what its cells show. */
type Noted = Pick<GameState, "board" | "autoCandidates">;

/** The notes of a cell, or every number if it has none. */
function held({ board }: Noted, row: number, col: number): Set<number> {
  const { candidates } = board[row][col];
  return candidates.size > 0 ? candidates : new Set(board.map((_, i) => i + 1));
}

/** What an empty cell shows with automatic candidates. */
function candidatesAt(state: Noted, row: number, col: number): Set<number> {
  const blocked = blockedValuesAt(state.board, row, col);
  return new Set([...held(state, row, col)].filter((v) => !blocked.has(v)));
}

/**
 * The board as its cells show it, for `<PuzzleGrid>`. Without automatic candidates that
 * is the board itself.
 */
export function shownBoard(state: Noted): BoardCell[][] {
  if (!state.autoCandidates) return state.board;
  return state.board.map((row, r) =>
    row.map((cell, c) =>
      cell.value === null
        ? { ...cell, candidates: candidatesAt(state, r, c) }
        : cell,
    ),
  );
}

/** Why a number can neither be added to the notes of an empty cell nor taken out. */
export type NoteRefusal =
  /** Its row or column has the number, so no note brings it back. */
  | "ruled-out"
  /** It is the only automatic candidate, and a cell keeps at least one. */
  | "last-candidate";

/** Why `toggledNotes` leaves the notes of an empty cell as they are, if it does. */
export function noteRefusal(
  state: Noted,
  row: number,
  col: number,
  value: number,
): NoteRefusal | null {
  if (!state.autoCandidates) return null;
  if (blockedValuesAt(state.board, row, col).has(value)) return "ruled-out";
  const shown = candidatesAt(state, row, col);
  return shown.size === 1 && shown.has(value) ? "last-candidate" : null;
}

/**
 * Notes to keep with automatic candidates. Those of every number strike out none and are
 * kept as no notes, so that the cell is as it was before, also when the switch goes off.
 */
function kept(notes: Set<number>, { board }: Noted): Set<number> {
  return notes.size === board.length ? new Set() : notes;
}

/**
 * The notes of an empty cell after a number is toggled there: one that the cell shows is
 * taken out, and another one is added, unless `noteRefusal` has a reason against it.
 */
export function toggledNotes(
  state: Noted,
  row: number,
  col: number,
  value: number,
): Set<number> {
  const { candidates } = state.board[row][col];
  if (noteRefusal(state, row, col, value) !== null) return candidates;
  const notes = new Set(
    state.autoCandidates ? held(state, row, col) : candidates,
  );
  if (!notes.delete(value)) notes.add(value);
  return state.autoCandidates ? kept(notes, state) : notes;
}

/**
 * The notes of an empty cell once a hint has shown what is `left` for it. With automatic
 * candidates, a number that only its row or column rules out is not struck out by that.
 */
export function notesLeft(
  state: Noted,
  row: number,
  col: number,
  left: readonly number[],
): Set<number> {
  const notes = new Set(left);
  if (!state.autoCandidates) return notes;
  const blocked = blockedValuesAt(state.board, row, col);
  for (const v of held(state, row, col)) if (blocked.has(v)) notes.add(v);
  return kept(notes, state);
}
