/**
 * guchopa's part in move logs and replays. The codes of its frequent actions in
 * a log:
 *
 * | Code | Action                | Arguments                        |
 * | ---- | --------------------- | -------------------------------- |
 * | `s`  | `select`              | row, column                      |
 * | `d`  | `select` with no cell |                                  |
 * | `m`  | `move`                | direction                        |
 * | `t`  | `cycle`, a tap        | row, column, the action's `at`   |
 * | `v`  | `place`               | hand                             |
 * | `g`  | `toggleHand`          | hand                             |
 * | `n`  | `toggleNote`          | hand                             |
 * | `x`  | `clear`               |                                  |
 * | `u`  | `undo`                |                                  |
 * | `y`  | `redo`                |                                  |
 *
 * A tap keeps its `at` as it is, on the page's clock: the reducer takes quick
 * taps on a cell for one step of undo by the difference between two of them.
 * The game of three hands has no such taps. It has the toggles instead, and a
 * double tap is a `select` with a `place`. A `cycle` from the keyboard keeps its
 * JSON, with the order of the hands in it.
 */
import {
  createGame,
  gameReducer,
  sameBoard,
  shownNotes,
  type Cell,
  type Direction,
  type GameAction,
  type GameState,
  type Grid,
  type Hand,
  type Puzzle,
} from "../../players/guchopa";
import { isCount, type ActionCodes } from "./log";
import { playBack, type BoardState, type Playback } from "./playback";

const DIRECTIONS: readonly unknown[] = [
  "up",
  "down",
  "left",
  "right",
] satisfies Direction[];

const HANDS: readonly unknown[] = [0, 1, 2] satisfies Hand[];

export const guchopaCodes: ActionCodes<GameAction> = {
  encode(action) {
    switch (action.type) {
      case "select":
        return action.cell === null
          ? ["d"]
          : ["s", action.cell.row, action.cell.col];
      case "move":
        return ["m", action.direction];
      case "cycle":
        return action.cell && !action.hands
          ? ["t", action.cell.row, action.cell.col, action.at]
          : null;
      case "place":
        return action.cell ? null : ["v", action.hand];
      case "toggleHand":
        return action.cell ? null : ["g", action.hand];
      case "toggleNote":
        return action.cell ? null : ["n", action.hand];
      case "clear":
        return action.cell ? null : ["x"];
      case "undo":
        return ["u"];
      case "redo":
        return ["y"];
      default:
        return null;
    }
  },

  decode(code, args) {
    const [first, second, third] = args;
    switch (`${code}/${args.length}`) {
      case "s/2":
        return isCount(first) && isCount(second)
          ? { type: "select", cell: { row: first, col: second } }
          : null;
      case "d/0":
        return { type: "select", cell: null };
      case "m/1":
        return DIRECTIONS.includes(first)
          ? { type: "move", direction: first as Direction }
          : null;
      case "t/3":
        return isCount(first) && isCount(second) && typeof third === "number"
          ? { type: "cycle", cell: { row: first, col: second }, at: third }
          : null;
      case "v/1":
        return HANDS.includes(first)
          ? { type: "place", hand: first as Hand }
          : null;
      case "g/1":
        return HANDS.includes(first)
          ? { type: "toggleHand", hand: first as Hand }
          : null;
      case "n/1":
        return HANDS.includes(first)
          ? { type: "toggleNote", hand: first as Hand }
          : null;
      case "x/0":
        return { type: "clear" };
      case "u/0":
        return { type: "undo" };
      case "y/0":
        return { type: "redo" };
      default:
        return null;
    }
  },
};

/** What the board shows in a replay. */
export interface GuchopaView extends BoardState {
  board: {
    /** The hands on the board. */
    cells: Grid;
    /** The hands that each empty cell shows as its note, in bit masks. */
    notes: readonly (readonly number[])[];
  };
  selected: Cell | null;
  flagged: readonly Cell[];
}

/** The playback of a play of `puzzle`, or null if its log can't be played. */
export function playBackGuchopa(
  puzzle: Puzzle,
  solution: Hand[][],
  { log, timeMs }: { log: unknown; timeMs: number },
): Playback<GuchopaView> | null {
  /** The board that was shown last, and a game that showed it. */
  let last: { game: GameState; board: GuchopaView["board"] } | null = null;
  return playBack(log, timeMs, guchopaCodes, {
    start: createGame(puzzle, solution),
    // It refuses hands and cells that the game doesn't have.
    reduce: gameReducer,
    view: (game) => {
      if (last === null || !sameBoard(last.game, game)) {
        const { cells } = game;
        last = { game, board: { cells, notes: shownNotes(game) } };
      }
      const { selected, flagged, status } = game;
      return {
        board: last.board,
        selected,
        flagged,
        solved: status === "solved",
      };
    },
  });
}
