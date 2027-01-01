import { noteRefusal, type NoteRefusal } from "../utils/candidates";
import type { GameState } from "./types";

/** Why a key or a button does nothing to the selected cell. */
export type EntryRefusal =
  | "solved"
  | "nothing-selected"
  /** The puzzle came with the number. */
  | "given"
  /** Only an empty cell takes notes. */
  | "filled"
  | "nothing-to-erase"
  | NoteRefusal;

/**
 * Why a number can't go into the selected cell, or with `noting` into its notes, and for
 * `null` why there is nothing to erase there. `null` is the answer if it can.
 */
export function entryRefusal(
  state: GameState,
  value: number | null,
  noting: boolean,
): EntryRefusal | null {
  if (state.completed) return "solved";
  if (state.selectedCell === null) return "nothing-selected";
  const [row, col] = state.selectedCell;
  const cell = state.board[row][col];
  if (cell.given) return "given";
  const isEmpty = cell.value === null;
  if (value === null) {
    return isEmpty && cell.candidates.size === 0 ? "nothing-to-erase" : null;
  }
  if (!noting) return null;
  return isEmpty ? noteRefusal(state, row, col, value) : "filled";
}
