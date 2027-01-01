import { describe, expect, it } from "vitest";
// From the entry of the package, as a host replays a play.
import {
  convertPuzzleResult,
  createInitialState,
  gameReducer,
  shownBoard,
  type GameAction,
  type GameState,
} from "../index";
import golden from "./golden-plays.json";

/*
 * Plays as a host has stored them, with what the board showed after each
 * action. They hold for every later version: a stored play has to lead to the
 * same game. So nothing in the file is ever changed. A new kind of action, or
 * a new variant of one, gets steps of its own.
 */

interface Play {
  name: string;
  start: Seen;
  steps: { what: string; action: GameAction; after: Seen }[];
}

interface Seen {
  /**
   * The rows of the board. A cell is its value, the candidates that it shows in
   * brackets, or a dot.
   */
  board: string[];
  selected: number[] | null;
  /** The cells marked as errors, as "row,column". */
  errors: string[];
  completed: boolean;
}

const { puzzle, solution } = convertPuzzleResult(golden);
const plays = golden.plays as Play[];

const seen = (state: GameState): Seen => ({
  board: shownBoard(state).map((row) =>
    row
      .map(({ value, candidates }) => {
        if (value !== null) return value;
        const marks = [...candidates].sort().join("");
        return marks === "" ? "." : `(${marks})`;
      })
      .join(" "),
  ),
  selected: state.selectedCell,
  errors: [...state.errors].sort(),
  completed: state.completed,
});

describe("a stored play", () => {
  it.each(plays)("leads to the same game: $name", ({ start, steps }) => {
    let state = createInitialState(puzzle, solution);
    expect(seen(state)).toEqual(start);
    steps.forEach(({ what, action, after }, i) => {
      state = gameReducer(state, action);
      expect(seen(state), `step ${i + 1}: ${what}`).toEqual(after);
    });
  });

  it("is there with every kind of action", () => {
    // A kind that is missing here does not pass the type check.
    const kinds: Record<GameAction["type"], true> = {
      SELECT_CELL: true,
      DESELECT: true,
      SET_VALUE: true,
      CLEAR_CELL: true,
      TOGGLE_CANDIDATE: true,
      CLEAR_CANDIDATES: true,
      SET_INPUT_MODE: true,
      SET_AUTO_CANDIDATES: true,
      RESET: true,
      CHECK: true,
      UNDO: true,
      REDO: true,
      FILL_ALL_CANDIDATES: true,
      APPLY_HINT: true,
    };
    const played = plays.flatMap(({ steps }) =>
      steps.map(({ action }) => action.type),
    );
    expect([...new Set(played)].sort()).toEqual(Object.keys(kinds).sort());
  });

  it("can undo its last 100 steps and no more", () => {
    const actions: GameAction[] = [
      { type: "SELECT_CELL", row: 0, col: 0 },
      ...Array.from({ length: 101 }, (_, step): GameAction => ({
        type: "SET_VALUE",
        value: 1 + (step % 2),
      })),
      ...Array.from({ length: 101 }, (): GameAction => ({ type: "UNDO" })),
    ];
    const start = createInitialState(puzzle, solution);
    expect(seen(actions.reduce(gameReducer, start)).board[0]).toBe("1 . . .");
  });
});
