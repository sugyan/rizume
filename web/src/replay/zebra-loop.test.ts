import type { GameAction } from "zebra-loop-player";
import { describe, expect, it } from "vitest";
import { decodeLog, encodeLog } from "./log";
import { zebraLoopCodes } from "./zebra-loop";

/** The action as a log that was stored as JSON gives it back. */
function throughLog(action: GameAction): unknown {
  const events = [{ at: 0, event: { kind: "action" as const, action } }];
  const stored: unknown = JSON.parse(
    JSON.stringify(encodeLog(events, zebraLoopCodes)),
  );
  return decodeLog(stored, zebraLoopCodes)?.events;
}

describe("zebraLoopCodes", () => {
  it.each<[GameAction, unknown[] | null]>([
    [{ type: "STROKE", cells: [0, 1, 7, 13] }, ["l", 0, 1, 7, 13]],
    [{ type: "TOGGLE_CROSS", side: 12 }, ["x", 12]],
    [{ type: "TOGGLE_CROSS", side: 12, overLine: true }, ["o", 12]],
    [{ type: "UNDO" }, ["u"]],
    [{ type: "REDO" }, ["y"]],
    // Too rare for a code of their own.
    [{ type: "RESET" }, null],
    [{ type: "CHECK" }, null],
    [{ type: "ERASE_MARKS", sides: [3, 12] }, null],
    [{ type: "APPLY_HINT", marks: [{ side: 3, mark: "line" }] }, null],
  ])("writes %j as %j and reads it back", (action, code) => {
    expect(zebraLoopCodes.encode(action)).toEqual(code);
    expect(throughLog(action)).toEqual([
      { at: 0, event: { kind: "action", action } },
    ]);
  });

  it("refuses arguments that make no action", () => {
    for (const [code, ...args] of [
      ["l"],
      ["l", 0, -1],
      ["l", 0, "1"],
      ["x"],
      ["x", 1.5],
      ["o", 1, 2],
      ["u", 1],
      ["z"],
    ] as [string, ...unknown[]][]) {
      expect(zebraLoopCodes.decode(code, args), code).toBeNull();
    }
  });
});
