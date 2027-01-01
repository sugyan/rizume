import type { GameAction, PuzzleResult } from "../../players/skyscrapers";
import { describe, expect, it } from "vitest";
import { encodeLog } from "./log";
import { viewAt } from "./playback";
import { playBackSkyscrapers, skyscrapersCodes } from "./skyscrapers";

// log.test.ts has the codes.

const none = [null, null];
const puzzle: PuzzleResult["puzzle"] = {
  board: {
    n: 2,
    cells: [
      [1, null],
      [null, null],
    ],
  },
  clues: { n: 2, top: none, bottom: none, left: none, right: none },
};
const solution: PuzzleResult["solution"] = {
  n: 2,
  cells: [
    [1, 2],
    [2, 1],
  ],
};

const select = (row: number, col: number): GameAction => ({
  type: "SELECT_CELL",
  row,
  col,
});
const value = (value: number): GameAction => ({ type: "SET_VALUE", value });

/** The playback of actions a second apart, the first at 0. */
function play(actions: GameAction[]) {
  const events = actions.map((action, i) => ({
    at: i * 1000,
    event: { kind: "action" as const, action },
  }));
  return playBackSkyscrapers(puzzle, solution, {
    log: encodeLog(events, skyscrapersCodes),
    timeMs: (actions.length - 1) * 1000,
  });
}

describe("playBackSkyscrapers", () => {
  it("shows what the player saw", () => {
    const playback = play([
      select(0, 1),
      value(1),
      { type: "CHECK" },
      value(2),
      select(1, 0),
      { type: "TOGGLE_CANDIDATE", value: 2 },
      value(2),
      select(1, 1),
      value(1),
    ]);
    const at = (second: number) => viewAt(playback!, second * 1000);
    expect(at(0).selectedCell).toEqual([0, 1]);
    expect(at(0).board[0][1].value).toBeNull();
    expect(at(1).board[0][1].value).toBe(1);
    expect(at(2).errors).toContain("0,1");
    expect(at(3).errors).not.toContain("0,1");
    expect(at(5).board[1][0].candidates).toEqual(new Set([2]));
    expect(at(7).solved).toBe(false);
    expect(at(8).solved).toBe(true);
    expect(at(8).board.map((row) => row.map(({ value }) => value))).toEqual(
      solution.cells,
    );
    expect(playback!.moments.map(({ at, kind }) => [at, kind])).toEqual([
      [1000, "move"],
      [2000, "check"],
      [3000, "move"],
      [5000, "move"],
      [6000, "move"],
      [8000, "move"],
    ]);
  });

  it("shows what Undo took back and Redo put in again", () => {
    const playback = play([
      select(0, 1),
      value(2),
      { type: "UNDO" },
      { type: "REDO" },
      select(1, 0),
      value(2),
      select(1, 1),
      value(1),
    ]);
    const shown = [1, 2, 3].map(
      (second) => viewAt(playback!, second * 1000).board[0][1].value,
    );
    expect(shown).toEqual([2, null, 2]);
    expect(viewAt(playback!, 7000).solved).toBe(true);
  });

  it("shows the candidates that the player saw", () => {
    const playback = play([
      { type: "SET_AUTO_CANDIDATES", on: true },
      select(1, 1),
      { type: "TOGGLE_CANDIDATE", value: 1 },
      { type: "SET_AUTO_CANDIDATES", on: false },
      { type: "SET_AUTO_CANDIDATES", on: false },
      { type: "CLEAR_CANDIDATES" },
      value(1),
      select(0, 1),
      value(2),
      select(1, 0),
      value(2),
    ]);
    /** What the two cells of the last row show. */
    const candidates = (second: number) =>
      viewAt(playback!, second * 1000).board[1].map(({ candidates }) => [
        ...candidates,
      ]);
    // The first cell has 1 over it.
    expect(candidates(0)).toEqual([[2], [1, 2]]);
    expect(candidates(2)).toEqual([[2], [2]]);
    expect(candidates(3)).toEqual([[], [2]]);
    expect(candidates(5)).toEqual([[], []]);
    // Each of them is a change on the board, and a stop of the replay. A selection
    // is none, and neither is a switch that was off already.
    expect(playback!.moments.map(({ at }) => at)).toEqual(
      [0, 2, 3, 5, 6, 8, 10].map((second) => second * 1000),
    );
  });

  it("refuses digits and cells that the board doesn't have", () => {
    const rest = [select(0, 1), value(2), select(1, 0), value(2)];
    const end = [select(1, 1), value(1)];
    expect(play([...rest, ...end])).not.toBeNull();
    for (const wrong of [
      [value(3)],
      [value(0)],
      [{ type: "SET_VALUE", value: "<b>" } as unknown as GameAction],
      [select(5, 0), value(1)],
    ]) {
      const actions = [...rest, ...wrong, { type: "UNDO" as const }, ...end];
      expect(play(actions), JSON.stringify(wrong)).toBeNull();
    }
  });
});
