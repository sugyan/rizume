import { describe, expect, it } from "vitest";
import { encodeLog, type ActionCodes, type PlayEvent } from "./log";
import {
  advance,
  momentAt,
  nextStop,
  playBack,
  previousStop,
  usualSpeed,
  viewAt,
  type Playback,
} from "./playback";

/**
 * A game for the tests: the player types "ABC", and can move a cursor, which
 * changes nothing on the board.
 */
type Action =
  | { type: "TYPE"; letter: string }
  | { type: "UNDO" }
  | { type: "CURSOR"; to: number }
  | { type: "CHECK" };

interface View {
  board: string;
  cursor: number;
  solved: boolean;
}

const codes: ActionCodes<Action> = { encode: () => null, decode: () => null };

const start: View = { board: "", cursor: 0, solved: false };

function reduce(state: View, action: Action): View {
  const onBoard = (board: string) => ({
    ...state,
    board,
    solved: board === "ABC",
  });
  switch (action.type) {
    case "TYPE":
      if (action.letter === "throw") throw new Error("No such letter");
      return onBoard(state.board + action.letter);
    case "UNDO":
      return onBoard(state.board.slice(0, -1));
    case "CURSOR":
      return { ...state, cursor: action.to };
    default:
      return state;
  }
}

/** A log of what happened at each time. */
function logOf(
  events: readonly [at: number, event: Action | PlayEvent<Action>][],
  truncated = false,
): unknown {
  const log = encodeLog(
    events.map(([at, event]) => ({
      at,
      event: "kind" in event ? event : { kind: "action", action: event },
    })),
    codes,
  );
  return truncated ? { ...log, truncated } : log;
}

function play(log: unknown, timeMs: number): Playback<View> | null {
  return playBack(log, timeMs, codes, {
    start,
    reduce,
    view: (state) => (state.board.includes("?") ? null : state),
  });
}

const type = (letter: string): Action => ({ type: "TYPE", letter });

/** A play that types A, B and C at the given times, and ends with C. */
function typed(a: number, b: number, c: number): Playback<View> {
  const playback = play(
    logOf([
      [a, type("A")],
      [b, type("B")],
      [c, type("C")],
    ]),
    c,
  );
  if (playback === null) throw new Error("The log can't be played");
  return playback;
}

describe("playBack", () => {
  it("shows the board as it was at each time", () => {
    const playback = typed(1000, 2000, 5000);
    const boardAt = (at: number) => viewAt(playback, at).board;
    expect([0, 999, 1000, 1999, 2000, 4999, 5000].map(boardAt)).toEqual([
      "",
      "",
      "A",
      "A",
      "AB",
      "AB",
      "ABC",
    ]);
    expect(playback.endsAt).toBe(5000);
    expect(viewAt(playback, 5000).solved).toBe(true);
  });

  it("tells changes on the board from the rest", () => {
    const playback = play(
      logOf([
        [100, { type: "CURSOR", to: 2 }],
        [200, type("B")],
        [300, { type: "UNDO" }],
        [400, type("ABC")],
      ]),
      400,
    );
    expect(viewAt(playback!, 100)).toEqual({ ...start, cursor: 2 });
    expect(playback!.moments).toEqual([
      { at: 200, kind: "move" },
      { at: 300, kind: "move" },
      { at: 400, kind: "move" },
    ]);
  });

  it("says when the player asked for help", () => {
    const playback = play(
      logOf([
        [100, { type: "CHECK" }],
        [200, { kind: "hint" }],
        [200, { type: "CHECK" }],
        [300, type("ABC")],
      ]),
      300,
    );
    expect(playback!.moments.map(({ kind }) => kind)).toEqual([
      "check",
      "hint",
      "check",
      "move",
    ]);
    expect(momentAt(playback!, 99)).toBeNull();
    expect(momentAt(playback!, 150)?.kind).toBe("check");
    expect(momentAt(playback!, 300)?.kind).toBe("move");
  });

  it("leaves out boards that nobody saw", () => {
    const playback = play(
      logOf([
        [0, type("A")],
        [500, type("X")],
        [500, { type: "UNDO" }],
        [500, type("BC")],
      ]),
      500,
    );
    expect(playback!.frames.map(({ at, view }) => [at, view.board])).toEqual([
      [0, ""],
      [0, "A"],
      [500, "ABC"],
    ]);
    // Even the first board gives way to a move at the very start.
    expect(viewAt(playback!, 0).board).toBe("A");
  });

  it("goes over pauses, which the times leave out", () => {
    const playback = play(
      logOf([
        [100, type("A")],
        [200, { kind: "pause" }],
        [200, { kind: "resume", pausedMs: 60_000 }],
        [300, type("BC")],
      ]),
      300,
    );
    expect(playback!.moments.map(({ at }) => at)).toEqual([100, 300]);
  });

  it("ends a log that was cut short at its last event", () => {
    const events: [number, Action][] = [
      [1000, type("A")],
      [2000, type("B")],
    ];
    const playback = play(logOf(events, true), 90_000);
    expect(playback).toMatchObject({ endsAt: 2000, truncated: true });
    // Unless it was cut short, a play that ends unsolved isn't one.
    expect(play(logOf(events), 90_000)).toBeNull();
  });

  it("keeps to the play's time", () => {
    // The browser that sent the log says both, and they may disagree.
    const playback = play(
      logOf([
        [1000, type("AB")],
        [9000, type("C")],
      ]),
      5000,
    );
    expect(playback!.moments.map(({ at }) => at)).toEqual([1000, 5000]);
    expect(playback!.endsAt).toBe(5000);
  });

  it("refuses a log that it can't play", () => {
    expect(play({ v: 2, events: [] }, 1000)).toBeNull();
    expect(play(logOf([]), 1000)).toBeNull();
    for (const letter of ["throw", "?"]) {
      const log = logOf([
        [100, type(letter)],
        [200, { type: "UNDO" }],
        [300, type("ABC")],
      ]);
      expect(play(log, 300), letter).toBeNull();
    }
  });
});

describe("nextStop and previousStop", () => {
  const playback = typed(1000, 2000, 5000);

  it("go from move to move", () => {
    const stops = [0];
    while (stops.at(-1)! < playback.endsAt) {
      stops.push(nextStop(playback, stops.at(-1)!));
    }
    expect(stops).toEqual([0, 1000, 2000, 5000]);
    const back = [5000];
    while (back.at(-1)! > 0) back.push(previousStop(playback, back.at(-1)!));
    expect(back).toEqual([5000, 2000, 1000, 0]);
  });

  it("start from the board that shows, also between two moves", () => {
    expect(nextStop(playback, 3000)).toBe(5000);
    expect(previousStop(playback, 3000)).toBe(1000);
    expect(previousStop(playback, 500)).toBe(0);
  });

  it("take moves at the same time as one", () => {
    const playback = play(
      logOf([
        [1000, type("A")],
        [2000, type("X")],
        [2000, { type: "UNDO" }],
        [3000, type("BC")],
      ]),
      3000,
    );
    expect(nextStop(playback!, 1000)).toBe(2000);
    expect(nextStop(playback!, 2000)).toBe(3000);
    expect(previousStop(playback!, 3000)).toBe(2000);
    expect(previousStop(playback!, 2000)).toBe(1000);
  });
});

describe("advance", () => {
  it("goes on at the replay's speed", () => {
    const playback = typed(1000, 2000, 3000);
    expect(advance(playback, 0, 600, 1)).toBe(600);
    expect(advance(playback, 600, 100, 4)).toBe(1000);
    // Also from one wait into the next.
    expect(advance(playback, 600, 500, 4)).toBe(2600);
  });

  it("shortens a long wait", () => {
    const playback = typed(1000, 61_000, 62_000);
    expect(advance(playback, 1000, 750, 1)).toBe(31_000);
    expect(advance(playback, 1000, 1500, 1)).toBe(61_000);
    expect(advance(playback, 1000, 2000, 1)).toBe(61_500);
    // The speed goes for what is left of it.
    expect(advance(playback, 1000, 750, 2)).toBe(61_000);
  });

  it("stops at the end", () => {
    const playback = typed(1000, 2000, 3000);
    expect(advance(playback, 2900, 5000, 16)).toBe(3000);
    expect(advance(playback, 3000, 100, 1)).toBe(3000);
  });
});

describe("usualSpeed", () => {
  it("is 1 for a play with few moves, however long it took", () => {
    expect(usualSpeed(typed(1000, 2000, 3000))).toBe(1);
    expect(usualSpeed(typed(100_000, 200_000, 300_000))).toBe(1);
  });

  it("is faster for a play with many moves", () => {
    const events = Array.from({ length: 150 }, (_, i): [number, Action] => [
      i * 1000,
      { type: "CURSOR", to: i + 1 },
    ]);
    const speedOf = (moves: number) =>
      usualSpeed(
        play(
          logOf([...events.slice(0, moves), [moves * 1000, type("ABC")]]),
          moves * 1000,
        )!,
      );
    expect(speedOf(50)).toBe(1);
    expect(speedOf(100)).toBe(2);
    expect(speedOf(150)).toBe(4);
  });
});
