/**
 * The codes of Zebra Loop's frequent actions in a move log:
 *
 * | Code | Action                         | Arguments               |
 * | ---- | ------------------------------ | ----------------------- |
 * | `l`  | `STROKE`                       | its cells, one or more  |
 * | `x`  | `TOGGLE_CROSS`                 | side                    |
 * | `o`  | `TOGGLE_CROSS` with `overLine` | side                    |
 * | `u`  | `UNDO`                         |                         |
 * | `y`  | `REDO`                         |                         |
 */
import type { GameAction } from "zebra-loop-player";
import { isCount, type ActionCodes } from "./log";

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
