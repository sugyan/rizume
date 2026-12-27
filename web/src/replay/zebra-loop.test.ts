import type {
  GameAction,
  Mark,
  Puzzle,
  Solution,
} from "../../players/zebra-loop";
import { describe, expect, it } from "vitest";
import { decodeLog, encodeLog } from "./log";
import { viewAt } from "./playback";
import { playBackZebraLoop, zebraLoopCodes } from "./zebra-loop";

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

describe("playBackZebraLoop", () => {
  // Four cells, and the loop around their common corner.
  const puzzle: Puzzle = {
    n: 2,
    black: [],
    walls: [],
    vertical: [2],
    horizontal: [2],
  };
  const solution: Solution = { n: 2, lines: [0, 1, 2, 3] };
  /** The playback of actions a second apart, the first at 0. */
  const play = (actions: GameAction[]) =>
    playBackZebraLoop(puzzle, solution, {
      log: encodeLog(
        actions.map((action, i) => ({
          at: i * 1000,
          event: { kind: "action", action },
        })),
        zebraLoopCodes,
      ),
      timeMs: (actions.length - 1) * 1000,
    });

  it("shows what the player saw", () => {
    const playback = play([
      { type: "TOGGLE_CROSS", side: 3 },
      { type: "CHECK" },
      { type: "UNDO" },
      { type: "STROKE", cells: [0, 1, 3] },
      { type: "STROKE", cells: [3, 2, 0] },
    ]);
    const at = (second: number) => viewAt(playback!, second * 1000);
    expect(at(0).board).toEqual(["unknown", "unknown", "unknown", "cross"]);
    expect(at(0).wrong).toEqual(new Set());
    expect(at(1).wrong).toEqual(new Set([3]));
    expect(at(2).board).not.toContain("cross");
    expect(at(3).solved).toBe(false);
    expect(at(4).solved).toBe(true);
    expect(at(4).board).toEqual(["line", "line", "line", "line"]);
    expect(playback!.moments.map(({ kind }) => kind)).toEqual([
      "move",
      "check",
      "move",
      "move",
      "move",
    ]);
  });

  it("refuses marks that the board doesn't have", () => {
    const hint = (mark: Mark): GameAction[] => [
      { type: "APPLY_HINT", marks: [{ side: 0, mark: mark as "line" }] },
      { type: "UNDO" },
      { type: "STROKE", cells: [0, 1, 3, 2, 0] },
    ];
    expect(play(hint("line"))).not.toBeNull();
    expect(play(hint("dot" as Mark))).toBeNull();
  });
});
