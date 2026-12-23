/**
 * The codes of Skyscrapers' frequent actions in a move log:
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
 */
import type { GameAction } from "skyscrapers-player";
import { isCount, type ActionCodes } from "./log";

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
      default:
        return null;
    }
  },
};
