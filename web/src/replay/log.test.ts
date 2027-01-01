import {
  convertPuzzleResult,
  createInitialState,
  gameReducer,
  type GameAction,
} from "../../players/skyscrapers";
import { describe, expect, it } from "vitest";
import * as log from "./log";
import { skyscrapersCodes } from "./skyscrapers";

// The log with the codes of Skyscrapers. guchopa.test.ts has guchopa's.
type PlayEvent = log.PlayEvent<GameAction>;
type TimedEvent = log.TimedEvent<GameAction>;
const encodeLog = (events: TimedEvent[], maxBytes?: number) =>
  log.encodeLog(events, skyscrapersCodes, maxBytes);
const decodeLog = (value: unknown) => log.decodeLog(value, skyscrapersCodes);

/** One of each action the player has, as `onAction` reports them. */
const ACTIONS: GameAction[] = [
  { type: "SELECT_CELL", row: 2, col: 3 },
  { type: "DESELECT" },
  { type: "SET_VALUE", value: 4 },
  { type: "CLEAR_CELL" },
  { type: "TOGGLE_CANDIDATE", value: 1 },
  { type: "CLEAR_CANDIDATES" },
  { type: "SET_INPUT_MODE", mode: "candidate" },
  { type: "SET_INPUT_MODE", mode: "answer" },
  { type: "SET_AUTO_CANDIDATES", on: true },
  { type: "UNDO" },
  { type: "REDO" },
  { type: "RESET" },
  { type: "CHECK" },
  { type: "FILL_ALL_CANDIDATES" },
  {
    type: "APPLY_HINT",
    actions: [
      { kind: "place", row: 0, col: 1, value: 3 },
      { kind: "eliminate", row: 1, col: 1, value: 2 },
    ],
    sync: {
      cells: [
        [0, 1],
        [1, 1],
      ],
      candidates: [
        [[], [3]],
        [[1, 4], []],
      ],
    },
  },
  {
    type: "APPLY_HINT",
    actions: [{ kind: "place", row: 3, col: 0, value: 1 }],
  },
];

/** Every kind of event, a few milliseconds apart. */
function everyEvent(): TimedEvent[] {
  const events: PlayEvent[] = [
    ...ACTIONS.map((action): PlayEvent => ({ kind: "action", action })),
    { kind: "hint" },
    { kind: "pause" },
    { kind: "resume", pausedMs: 61_234 },
  ];
  return events.map((event, i) => ({ at: 100 + i * 7, event }));
}

/** The log as the Worker stores it and the API serves it: JSON text. */
function throughJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("encodeLog and decodeLog", () => {
  it("bring back every event", () => {
    const events = everyEvent();
    expect(decodeLog(throughJson(encodeLog(events)))).toEqual({
      events,
      truncated: false,
    });
  });

  it("write times as the milliseconds since the previous event", () => {
    const stored = encodeLog([
      { at: 1200, event: { kind: "action", action: ACTIONS[0] } },
      { at: 1200, event: { kind: "pause" } },
      { at: 1200, event: { kind: "resume", pausedMs: 5000 } },
      {
        at: 2050,
        event: { kind: "action", action: { type: "SET_VALUE", value: 4 } },
      },
    ]);
    expect(stored).toEqual({
      v: log.LOG_VERSION,
      events: [
        [1200, "s", 2, 3],
        [0, "p"],
        [0, "r", 5000],
        [850, "v", 4],
      ],
    });
  });

  it("keep rare actions as they are", () => {
    const reset: GameAction = { type: "RESET" };
    expect(
      encodeLog([{ at: 5, event: { kind: "action", action: reset } }]).events,
    ).toEqual([[5, "a", { type: "RESET" }]]);
  });

  it("write a frequent action in about 15 bytes", () => {
    const events: TimedEvent[] = Array.from({ length: 300 }, (_, i) => ({
      at: i * 1500,
      event: {
        kind: "action",
        action:
          i % 2 === 0
            ? { type: "SELECT_CELL", row: i % 6, col: (i * 5) % 6 }
            : { type: "TOGGLE_CANDIDATE", value: (i % 6) + 1 },
      },
    }));
    const bytes = JSON.stringify(encodeLog(events)).length;
    expect(bytes / events.length).toBeLessThanOrEqual(15);
  });

  it("read an empty play", () => {
    expect(decodeLog(throughJson(encodeLog([])))).toEqual({
      events: [],
      truncated: false,
    });
  });
});

describe("encodeLog for a long play", () => {
  const events: TimedEvent[] = Array.from({ length: 50 }, (_, i) => ({
    at: i * 1000,
    event: { kind: "action", action: { type: "SET_VALUE", value: 1 } },
  }));

  it("keeps the first events that fit", () => {
    const maxBytes = 200;
    const stored = encodeLog(events, maxBytes);
    expect(stored.truncated).toBe(true);
    expect(stored.events.length).toBeGreaterThan(0);
    expect(JSON.stringify(stored).length).toBeLessThanOrEqual(maxBytes);
    // One more event wouldn't have fit.
    const longer = {
      ...stored,
      events: encodeLog(events).events.slice(0, stored.events.length + 1),
    };
    expect(JSON.stringify(longer).length).toBeGreaterThan(maxBytes);

    const decoded = decodeLog(throughJson(stored));
    expect(decoded?.truncated).toBe(true);
    expect(decoded?.events).toEqual(events.slice(0, stored.events.length));
  });

  it("keeps everything when it fits", () => {
    const whole = encodeLog(events);
    const bytes = JSON.stringify(whole).length;
    expect(encodeLog(events, bytes)).toEqual(whole);
    expect(encodeLog(events, bytes - 1).truncated).toBe(true);
  });
});

describe("decodeLog", () => {
  it("refuses what encodeLog doesn't write", () => {
    for (const value of [
      null,
      "log",
      [],
      { events: [] },
      { v: 2, events: [] },
      { v: 1 },
      { v: 1, events: {} },
      { v: 1, events: [], truncated: false },
      { v: 1, events: [[]] },
      { v: 1, events: ["s"] },
      { v: 1, events: [[-1, "d"]] },
      { v: 1, events: [[0.5, "d"]] },
      { v: 1, events: [["5", "d"]] },
      { v: 1, events: [[5, "z"]] },
      { v: 1, events: [[5, "d", 1]] },
      { v: 1, events: [[5, "s", 1]] },
      { v: 1, events: [[5, "s", 1, -2]] },
      { v: 1, events: [[5, "v", "4"]] },
      { v: 1, events: [[5, "m", "color"]] },
      { v: 1, events: [[5, "r"]] },
      { v: 1, events: [[5, "a"]] },
      { v: 1, events: [[5, "a", "RESET"]] },
      { v: 1, events: [[5, "a", { kind: "RESET" }]] },
    ]) {
      expect(decodeLog(value), JSON.stringify(value)).toBeNull();
    }
  });
});

describe("a decoded log", () => {
  it("replays through the player's reducer to the board the player saw", () => {
    const solution = {
      n: 3,
      cells: [
        [1, 2, 3],
        [2, 3, 1],
        [3, 1, 2],
      ],
    };
    const none = [null, null, null];
    const game = convertPuzzleResult({
      puzzle: {
        board: {
          n: 3,
          cells: [
            [1, null, null],
            [null, 3, null],
            [null, null, 2],
          ],
        },
        clues: { n: 3, top: none, bottom: none, left: none, right: none },
      },
      solution,
    });
    const select = (row: number, col: number): GameAction => ({
      type: "SELECT_CELL",
      row,
      col,
    });
    const value = (value: number): GameAction => ({ type: "SET_VALUE", value });
    const actions: GameAction[] = [
      select(0, 1),
      value(3),
      { type: "CHECK" },
      { type: "UNDO" },
      { type: "SET_INPUT_MODE", mode: "candidate" },
      select(0, 2),
      { type: "TOGGLE_CANDIDATE", value: 3 },
      { type: "SET_INPUT_MODE", mode: "answer" },
      value(3),
      select(0, 1),
      value(2),
      { type: "FILL_ALL_CANDIDATES" },
      select(1, 0),
      value(2),
      select(1, 2),
      value(1),
      select(2, 0),
      { type: "CLEAR_CANDIDATES" },
      value(3),
      select(2, 1),
      value(1),
    ];
    const events: TimedEvent[] = actions.map((action, i) => ({
      at: i * 400,
      event: { kind: "action", action },
    }));
    events.splice(5, 0, { at: 2000, event: { kind: "pause" } });
    events.splice(6, 0, {
      at: 2000,
      event: { kind: "resume", pausedMs: 9000 },
    });
    events.splice(12, 0, { at: 4000, event: { kind: "hint" } });

    const decoded = decodeLog(throughJson(encodeLog(events)));
    let state = createInitialState(game.puzzle, game.solution);
    let completedAt: number | null = null;
    for (const { at, event } of decoded?.events ?? []) {
      if (event.kind !== "action") continue;
      state = gameReducer(state, event.action);
      if (state.completed) completedAt ??= at;
    }
    expect(state.completed).toBe(true);
    expect(state.board.map((row) => row.map((cell) => cell.value))).toEqual(
      solution.cells,
    );
    expect(completedAt).toBe(events.at(-1)?.at);
  });
});
