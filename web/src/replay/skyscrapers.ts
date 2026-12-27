/**
 * Skyscrapers' part in move logs and replays. The codes of its frequent
 * actions in a log:
 *
 * | Code | Action             | Arguments   |
 * | ---- | ------------------ | ----------- |
 * | `s`  | `SELECT_CELL`      | row, column |
 * | `d`  | `DESELECT`         |             |
 * | `v`  | `SET_VALUE`        | value       |
 * | `x`  | `CLEAR_CELL`       |             |
 * | `c`  | `TOGGLE_CANDIDATE` | value       |
 * | `e`  | `CLEAR_CANDIDATES` |             |
 * | `m`  | `SET_INPUT_MODE`   | mode        |
 * | `u`  | `UNDO`             |             |
 * | `y`  | `REDO`             |             |
 */
import {
  convertPuzzleResult,
  createInitialState,
  gameReducer,
  type BoardCell,
  type GameAction,
  type PuzzleResult,
} from "../../players/skyscrapers";
import { isCount, type ActionCodes } from "./log";
import { playBack, type BoardState, type Playback } from "./playback";

export const skyscrapersCodes: ActionCodes<GameAction> = {
  encode(action) {
    switch (action.type) {
      case "SELECT_CELL":
        return ["s", action.row, action.col];
      case "DESELECT":
        return ["d"];
      case "SET_VALUE":
        return ["v", action.value];
      case "CLEAR_CELL":
        return ["x"];
      case "TOGGLE_CANDIDATE":
        return ["c", action.value];
      case "CLEAR_CANDIDATES":
        return ["e"];
      case "SET_INPUT_MODE":
        return ["m", action.mode];
      case "UNDO":
        return ["u"];
      case "REDO":
        return ["y"];
      default:
        return null;
    }
  },

  decode(code, args) {
    const [first, second] = args;
    switch (`${code}/${args.length}`) {
      case "s/2":
        return isCount(first) && isCount(second)
          ? { type: "SELECT_CELL", row: first, col: second }
          : null;
      case "d/0":
        return { type: "DESELECT" };
      case "v/1":
        return isCount(first) ? { type: "SET_VALUE", value: first } : null;
      case "x/0":
        return { type: "CLEAR_CELL" };
      case "c/1":
        return isCount(first)
          ? { type: "TOGGLE_CANDIDATE", value: first }
          : null;
      case "e/0":
        return { type: "CLEAR_CANDIDATES" };
      case "m/1":
        return first === "answer" || first === "candidate"
          ? { type: "SET_INPUT_MODE", mode: first }
          : null;
      case "u/0":
        return { type: "UNDO" };
      case "y/0":
        return { type: "REDO" };
      default:
        return null;
    }
  },
};

/** What the board shows in a replay. */
export interface SkyscrapersView extends BoardState {
  board: BoardCell[][];
  selectedCell: [number, number] | null;
  errors: Set<string>;
}

/** The playback of a play of `puzzle`, or null if its log can't be played. */
export function playBackSkyscrapers(
  puzzle: PuzzleResult["puzzle"],
  solution: PuzzleResult["solution"],
  { log, timeMs }: { log: unknown; timeMs: number },
): Playback<SkyscrapersView> | null {
  const game = convertPuzzleResult({ puzzle, solution });
  const isDigit = (value: number) =>
    isCount(value) && 1 <= value && value <= game.puzzle.n;
  return playBack(log, timeMs, skyscrapersCodes, {
    start: createInitialState(game.puzzle, game.solution),
    reduce: gameReducer,
    view: ({ board, selectedCell, errors, completed }) =>
      // The reducer puts any value into a cell.
      board
        .flat()
        .every(
          ({ value, candidates }) =>
            (value === null || isDigit(value)) &&
            [...candidates].every(isDigit),
        )
        ? { board, selectedCell, errors, solved: completed }
        : null,
  });
}
