/**
 * The codes of guchopa's frequent actions in a move log:
 *
 * | Code | Action                | Arguments                        |
 * | ---- | --------------------- | -------------------------------- |
 * | `s`  | `select`              | row, column                      |
 * | `d`  | `select` with no cell |                                  |
 * | `m`  | `move`                | direction                        |
 * | `t`  | `cycle`, a tap        | row, column, the action's `at`   |
 * | `v`  | `place`               | hand                             |
 * | `x`  | `clear`               |                                  |
 * | `u`  | `undo`                |                                  |
 * | `y`  | `redo`                |                                  |
 *
 * A tap keeps its `at` as it is, on the page's clock: the reducer takes quick
 * taps on a cell for one step of undo by the difference between two of them.
 */
import type { Direction, GameAction, Hand } from "guchopa-player";
import { isCount, type ActionCodes } from "./log";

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
        return action.cell
          ? ["t", action.cell.row, action.cell.col, action.at]
          : null;
      case "place":
        return action.cell ? null : ["v", action.hand];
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
