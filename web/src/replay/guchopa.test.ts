import {
  createGame,
  CYCLE_MERGE_MS,
  gameReducer,
  type GameAction,
} from "guchopa-player";
import { fixtures } from "guchopa-player/testing";
import { describe, expect, it } from "vitest";
import { guchopaCodes } from "./guchopa";
import { decodeLog, encodeLog, type TimedEvent } from "./log";

/** Actions a second apart. */
function events(actions: GameAction[]): TimedEvent<GameAction>[] {
  return actions.map((action, i) => ({
    at: i * 1000,
    event: { kind: "action", action },
  }));
}

/** The actions of a log that was stored as JSON. */
function throughLog(actions: GameAction[]): GameAction[] {
  const stored: unknown = JSON.parse(
    JSON.stringify(encodeLog(events(actions), guchopaCodes)),
  );
  return (decodeLog(stored, guchopaCodes)?.events ?? []).flatMap(({ event }) =>
    event.kind === "action" ? [event.action] : [],
  );
}

describe("guchopaCodes", () => {
  it.each<[GameAction, unknown[]]>([
    [{ type: "select", cell: { row: 2, col: 3 } }, ["s", 2, 3]],
    [{ type: "select", cell: null }, ["d"]],
    [{ type: "move", direction: "left" }, ["m", "left"]],
    [
      { type: "cycle", cell: { row: 1, col: 0 }, at: 5230.6 },
      ["t", 1, 0, 5230.6],
    ],
    [{ type: "place", hand: 1 }, ["v", 1]],
    [{ type: "clear" }, ["x"]],
    [{ type: "undo" }, ["u"]],
    [{ type: "redo" }, ["y"]],
  ])("writes %j as %j and reads it back", (action, code) => {
    expect(guchopaCodes.encode(action)).toEqual(code);
    expect(throughLog([action])).toEqual([action]);
  });

  it.each<[GameAction]>([
    [{ type: "cycle", at: 5230.6 }],
    [{ type: "place", cell: { row: 0, col: 1 }, hand: 0 }],
    [{ type: "clear", cell: { row: 0, col: 1 } }],
    [{ type: "reset" }],
    [{ type: "check" }],
    [{ type: "countHint" }],
    [
      {
        type: "applyHint",
        actions: [{ kind: "place", cell: { row: 0, col: 1 }, hand: 0 }],
      },
    ],
    [{ type: "reveal", cell: { row: 0, col: 1 } }],
  ])("keeps %j as it is", (action) => {
    expect(guchopaCodes.encode(action)).toBeNull();
    expect(throughLog([action])).toEqual([action]);
  });

  it("refuses arguments that make no action", () => {
    for (const [code, ...args] of [
      ["s", 1],
      ["s", 1, -1],
      ["m", "north"],
      ["t", 1, 0],
      ["t", 1, 0, "5"],
      ["v", 3],
      ["v", "rock"],
      ["u", 1],
      ["z"],
    ] as [string, ...unknown[]][]) {
      expect(guchopaCodes.decode(code, args), code).toBeNull();
    }
  });
});

describe("a decoded guchopa log", () => {
  it("replays through the player's reducer to the board the player saw", () => {
    const { puzzle, solution } = fixtures.easy4;
    const [row, col] = [2, 0];
    const actions: GameAction[] = [
      // Two quick taps are one step of undo, and two slow ones are two.
      { type: "cycle", cell: { row, col }, at: 1000.25 },
      { type: "cycle", cell: { row, col }, at: 1000.25 + CYCLE_MERGE_MS },
      { type: "undo" },
      { type: "cycle", cell: { row, col }, at: 5000 },
      { type: "cycle", cell: { row, col }, at: 5000.5 + CYCLE_MERGE_MS },
      { type: "undo" },
      { type: "check" },
      ...solution.flatMap((hands, row) =>
        hands.flatMap((hand, col): GameAction[] => [
          { type: "select", cell: { row, col } },
          { type: "place", hand },
        ]),
      ),
    ];
    /** The game after each action. */
    const play = (actions: GameAction[]) => {
      let game = createGame(puzzle, solution);
      return actions.map((action) => {
        game = gameReducer(game, action);
        return game;
      });
    };
    const states = play(throughLog(actions));
    expect(states).toEqual(play(actions));
    expect(states[2].cells[row][col]).toBeNull();
    expect(states[5].cells[row][col]).toBe(0);
    expect(states.at(-1)?.status).toBe("solved");
    expect(states.at(-1)?.cells).toEqual(solution);
  });
});
