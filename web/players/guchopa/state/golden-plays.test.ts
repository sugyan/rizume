import { describe, expect, it } from "vitest";
// From the entry of the package, as a host replays a play.
import {
  createGame,
  gameReducer,
  handsOf,
  shownNotes,
  type GameAction,
  type GameState,
  type Hand,
  type Puzzle,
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
  puzzle: Puzzle;
  solution: Hand[][];
  start: Seen;
  steps: { what: string; action: GameAction; after: Seen }[];
}

interface Seen {
  /**
   * The rows of the board. A cell is its hand, R, P or S, the hands that it
   * shows as possible in brackets, or a dot.
   */
  board: string[];
  /** The row and the column. */
  selected: number[] | null;
  /** The cells that a check has found to be wrong, as "row,column". */
  flagged: string[];
  solved: boolean;
}

const plays = golden as Play[];

const letters = (hands: Hand[]) => hands.map((hand) => "RPS"[hand]).join("");

const seen = (state: GameState): Seen => {
  const notes = shownNotes(state).map((row) => row.map(handsOf));
  return {
    board: state.cells.map((row, r) =>
      row
        .map((hand, c) => {
          if (hand !== null) return letters([hand]);
          return notes[r][c].length > 0 ? `(${letters(notes[r][c])})` : ".";
        })
        .join(" "),
    ),
    selected: state.selected && [state.selected.row, state.selected.col],
    flagged: state.flagged.map(({ row, col }) => `${row},${col}`),
    solved: state.status === "solved",
  };
};

describe("a stored play", () => {
  it.each(plays)(
    "leads to the same game: $name",
    ({ puzzle, solution, start, steps }) => {
      let state = createGame(puzzle, solution);
      expect(seen(state)).toEqual(start);
      steps.forEach(({ what, action, after }, i) => {
        state = gameReducer(state, action);
        expect(seen(state), `step ${i + 1}: ${what}`).toEqual(after);
      });
    },
  );

  it("is there with every kind of action", () => {
    // A kind that is missing here does not pass the type check.
    const kinds: Record<GameAction["type"], true> = {
      select: true,
      move: true,
      cycle: true,
      place: true,
      toggleHand: true,
      toggleNote: true,
      clear: true,
      setAutoCandidates: true,
      undo: true,
      redo: true,
      reset: true,
      check: true,
      countHint: true,
      applyHint: true,
      reveal: true,
    };
    const played = plays.flatMap(({ steps }) =>
      steps.map(({ action }) => action.type),
    );
    expect([...new Set(played)].sort()).toEqual(Object.keys(kinds).sort());
  });

  it("can undo its last 200 steps and no more", () => {
    const [{ puzzle, solution }] = plays;
    const actions: GameAction[] = [
      { type: "select", cell: { row: 0, col: 0 } },
      ...Array.from({ length: 201 }, (_, step): GameAction => ({
        type: "place",
        hand: step % 2 === 0 ? 0 : 1,
      })),
      ...Array.from({ length: 201 }, (): GameAction => ({ type: "undo" })),
    ];
    const start = createGame(puzzle, solution);
    expect(seen(actions.reduce(gameReducer, start)).board[0]).toBe("R . . .");
  });
});
