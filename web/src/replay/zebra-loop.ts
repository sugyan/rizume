/**
 * Zebra Loop's part in move logs and replays. The codes of its frequent
 * actions in a log:
 *
 * | Code | Action                         | Arguments               |
 * | ---- | ------------------------------ | ----------------------- |
 * | `l`  | `STROKE`                       | its cells, one or more  |
 * | `x`  | `TOGGLE_CROSS`                 | side                    |
 * | `o`  | `TOGGLE_CROSS` with `overLine` | side                    |
 * | `u`  | `UNDO`                         |                         |
 * | `y`  | `REDO`                         |                         |
 */
import {
  createInitialState,
  gameReducer,
  type GameAction,
  type Mark,
  type Marks,
  type Puzzle,
  type Solution,
} from "../../players/zebra-loop";
import { isCount, type ActionCodes } from "./log";
import { playBack, type BoardState, type Playback } from "./playback";

export const zebraLoopCodes: ActionCodes<GameAction> = {
  encode(action) {
    switch (action.type) {
      case "STROKE":
        return ["l", ...action.cells];
      case "TOGGLE_CROSS":
        return [action.overLine ? "o" : "x", action.side];
      case "UNDO":
        return ["u"];
      case "REDO":
        return ["y"];
      default:
        return null;
    }
  },

  decode(code, args) {
    if (code === "l") {
      return args.length > 0 && args.every(isCount)
        ? { type: "STROKE", cells: args }
        : null;
    }
    const [side] = args;
    switch (`${code}/${args.length}`) {
      case "x/1":
        return isCount(side) ? { type: "TOGGLE_CROSS", side } : null;
      case "o/1":
        return isCount(side)
          ? { type: "TOGGLE_CROSS", side, overLine: true }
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

const MARKS: readonly unknown[] = ["unknown", "line", "cross"] satisfies Mark[];

/** What the board shows in a replay. */
export interface ZebraLoopView extends BoardState {
  /** The marks on the board. */
  board: Marks;
  wrong: ReadonlySet<number>;
}

/** The playback of a play of `puzzle`, or null if its log can't be played. */
export function playBackZebraLoop(
  puzzle: Puzzle,
  solution: Solution,
  { log, timeMs }: { log: unknown; timeMs: number },
): Playback<ZebraLoopView> | null {
  return playBack(log, timeMs, zebraLoopCodes, {
    start: createInitialState(puzzle, solution),
    reduce: gameReducer,
    view: ({ marks, wrong, completed }) =>
      // The reducer takes whatever a hint puts on a side for a mark.
      marks.every((mark) => MARKS.includes(mark))
        ? { board: marks, wrong, solved: completed }
        : null,
  });
}
