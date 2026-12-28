import {
  createGame,
  CYCLE_MERGE_MS,
  gameReducer,
  type GameAction,
} from "../../players/guchopa";
import { fixtures, type Fixture } from "../../players/guchopa/testing";
import { describe, expect, it } from "vitest";
import { guchopaCodes, playBackGuchopa } from "./guchopa";
import { decodeLog, encodeLog, type TimedEvent } from "./log";
import { viewAt } from "./playback";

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
    [{ type: "toggleHand", hand: 2 }, ["g", 2]],
    [{ type: "toggleNote", hand: 0 }, ["n", 0]],
    [{ type: "clear" }, ["x"]],
    [{ type: "undo" }, ["u"]],
    [{ type: "redo" }, ["y"]],
  ])("writes %j as %j and reads it back", (action, code) => {
    expect(guchopaCodes.encode(action)).toEqual(code);
    expect(throughLog([action])).toEqual([action]);
  });

  it.each<[GameAction]>([
    [{ type: "cycle", at: 5230.6 }],
    [{ type: "cycle", at: 5230.6, hands: [0, 2, 1] }],
    [{ type: "cycle", cell: { row: 1, col: 0 }, at: 5230.6, hands: [0, 1] }],
    [{ type: "place", cell: { row: 0, col: 1 }, hand: 0 }],
    [{ type: "toggleHand", cell: { row: 0, col: 1 }, hand: 2 }],
    [{ type: "toggleNote", cell: { row: 0, col: 1 }, hand: 0 }],
    [{ type: "clear", cell: { row: 0, col: 1 } }],
    [{ type: "setAutoCandidates", on: true }],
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
      ["g", 3],
      ["n", -1],
      ["n"],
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

describe("playBackGuchopa", () => {
  /** Plays of a puzzle: actions that solve it, and what plays them back. */
  const playsOf = ({ puzzle, solution }: Fixture) => ({
    fill: solution.flatMap((hands, row) =>
      hands.map((hand, col): GameAction => ({
        type: "place",
        cell: { row, col },
        hand,
      })),
    ),
    /** The playback of actions a second apart, the first at 0. */
    play: (actions: GameAction[]) =>
      playBackGuchopa(puzzle, solution, {
        log: encodeLog(events(actions), guchopaCodes),
        timeMs: (actions.length - 1) * 1000,
      }),
  });
  const { puzzle, solution } = fixtures.easy4;
  const { fill, play } = playsOf(fixtures.easy4);

  it("shows what the player saw", () => {
    const cell = { row: 2, col: 0 };
    const wrong = solution[2][0] === 0 ? 1 : 0;
    const playback = play([
      { type: "select", cell },
      { type: "place", hand: wrong },
      { type: "check" },
      { type: "undo" },
      ...fill,
    ]);
    const at = (second: number) => viewAt(playback!, second * 1000);
    expect(at(0)).toMatchObject({ selected: cell, solved: false });
    expect(at(0).board.cells[2][0]).toBeNull();
    expect(at(1).board.cells[2][0]).toBe(wrong);
    expect(at(2).flagged).toEqual([cell]);
    expect(at(3).board.cells[2][0]).toBeNull();
    expect(at(3 + fill.length)).toMatchObject({
      board: { cells: solution },
      solved: true,
    });
    expect(playback!.moments.slice(0, 3)).toEqual([
      { at: 1000, kind: "move" },
      { at: 2000, kind: "check" },
      { at: 3000, kind: "move" },
    ]);
  });

  it("shows the notes of the game of three hands", () => {
    const { fill, play } = playsOf(fixtures.threeMixedEasy6);
    const playback = play([
      { type: "select", cell: { row: 5, col: 1 } },
      { type: "toggleNote", hand: 0 },
      { type: "toggleNote", hand: 2 },
      { type: "setAutoCandidates", on: true },
      { type: "setAutoCandidates", on: false },
      { type: "toggleHand", hand: 0 },
      ...fill,
    ]);
    /** The notes in two empty cells of the last row, which are bit masks. */
    const notes = (second: number) => {
      const [, noted, , blank] = viewAt(playback!, second * 1000).board
        .notes[5];
      return [noted, blank];
    };
    expect(notes(0)).toEqual([0, 0]);
    expect(notes(1)).toEqual([0b001, 0]);
    expect(notes(2)).toEqual([0b101, 0]);
    // The row has its two scissors, which leaves rock and paper.
    expect(notes(3)).toEqual([0b001, 0b011]);
    expect(notes(4)).toEqual([0b101, 0]);
    expect(notes(5)).toEqual([0, 0]);
    // Each of them is a change on the board, and a stop of the replay.
    expect(playback!.moments.slice(0, 5)).toEqual(
      [1, 2, 3, 4, 5].map((second) => ({ at: second * 1000, kind: "move" })),
    );
    expect(viewAt(playback!, playback!.endsAt).solved).toBe(true);
  });

  it("leaves out hands and cells that the board doesn't have", () => {
    const strange = [
      { type: "place", cell: { row: 9, col: 9 }, hand: 0 },
      { type: "place", cell: { row: 2, col: 0 }, hand: 7 },
      { type: "select", cell: { row: 9, col: 9 } },
    ] as GameAction[];
    const playback = play([...strange, ...fill]);
    const view = viewAt(playback!, 2000);
    expect(view.board.cells).toEqual(puzzle.givens);
    expect(view.selected).not.toEqual({ row: 9, col: 9 });
  });

  it("refuses an action that the game doesn't have", () => {
    const strange = { type: "dance" } as unknown as GameAction;
    expect(play([strange, ...fill])).toBeNull();
  });
});
