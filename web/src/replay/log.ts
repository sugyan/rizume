/**
 * The move log of a daily play (docs/design.md, section 6.2): every action
 * that reached the player's reducer, each hint request, and each time the
 * timer paused and resumed, with when it happened.
 *
 * Stored form, version 1: `{ "v": 1, "events": [[dt, code, ...args], ...] }`.
 * `dt` is the milliseconds on the play's timer since the previous event, or
 * since Start for the first event. The timer stops while the play is paused,
 * so the events' `dt` add up to the play's time when its last event came.
 *
 * | Code | Event                    | Arguments            |
 * | ---- | ------------------------ | -------------------- |
 * | `s`  | `SELECT_CELL`            | row, column          |
 * | `d`  | `DESELECT`               |                      |
 * | `v`  | `SET_VALUE`              | value                |
 * | `x`  | `CLEAR_CELL`             |                      |
 * | `c`  | `TOGGLE_CANDIDATE`       | value                |
 * | `e`  | `CLEAR_CANDIDATES`       |                      |
 * | `m`  | `SET_INPUT_MODE`         | mode                 |
 * | `u`  | `UNDO`                   |                      |
 * | `a`  | Any other action         | the action's JSON    |
 * | `h`  | The player asked a hint  |                      |
 * | `p`  | The timer paused         |                      |
 * | `r`  | The timer resumed        | the pause's length   |
 *
 * Frequent actions have short codes. Rare ones, such as `RESET`, `CHECK`,
 * `FILL_ALL_CANDIDATES` and `APPLY_HINT`, keep their `GameAction` JSON, and
 * so will actions the player adds later. A log too long for the Worker keeps
 * its first events and says `"truncated": true`.
 */
import type { GameAction } from "skyscrapers-player";

/** The version of the stored form that this module writes. */
export const LOG_VERSION = 1;

/**
 * The longest stored log, in bytes of JSON: `MAX_LOG_BYTES` in
 * crates/core/src/play.rs.
 */
export const MAX_LOG_BYTES = 64 * 1024;

/** Something that happened during a play. */
export type PlayEvent =
  /** An action that reached the player's reducer. */
  | { kind: "action"; action: GameAction }
  /** The player asked for a hint. What came of it follows as actions. */
  | { kind: "hint" }
  /** The timer paused, since the page was hidden or lost focus. */
  | { kind: "pause" }
  /** The timer resumed after a pause of `pausedMs`, which the play's time leaves out. */
  | { kind: "resume"; pausedMs: number };

/** An event, and when it happened: milliseconds on the play's timer. */
export interface TimedEvent {
  at: number;
  event: PlayEvent;
}

/** A log in its stored form. */
export interface StoredLog {
  v: typeof LOG_VERSION;
  events: unknown[][];
  /** Present when the log was too long to keep whole. */
  truncated?: true;
}

/** An event's code and arguments. */
function encodeEvent(event: PlayEvent): unknown[] {
  switch (event.kind) {
    case "hint":
      return ["h"];
    case "pause":
      return ["p"];
    case "resume":
      return ["r", event.pausedMs];
    case "action":
      return encodeAction(event.action);
  }
}

function encodeAction(action: GameAction): unknown[] {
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
      return ["a", action];
  }
}

/**
 * The stored form of `events`, which are in the order they happened. If the
 * whole log is longer than `maxBytes` of JSON, it keeps the first events
 * that fit.
 */
export function encodeLog(
  events: readonly TimedEvent[],
  maxBytes: number = MAX_LOG_BYTES,
): StoredLog {
  let previous = 0;
  const encoded = events.map(({ at, event }) => {
    const dt = at - previous;
    previous = at;
    return [dt, ...encodeEvent(event)];
  });
  const log: StoredLog = { v: LOG_VERSION, events: encoded };
  if (JSON.stringify(log).length <= maxBytes) return log;

  // The JSON is ASCII, so its length is its size in bytes. Each event after
  // the first adds a comma.
  let bytes = JSON.stringify({ ...log, events: [], truncated: true }).length;
  let kept = 0;
  for (const event of encoded) {
    bytes += JSON.stringify(event).length + (kept > 0 ? 1 : 0);
    if (bytes > maxBytes) break;
    kept += 1;
  }
  return { v: LOG_VERSION, events: encoded.slice(0, kept), truncated: true };
}

/** A log read back: its events, and whether it was cut short. */
export interface DecodedLog {
  events: TimedEvent[];
  truncated: boolean;
}

/**
 * Reads a log that `encodeLog` wrote, or returns null if `value` isn't one.
 * The log comes from the API, so it is checked rather than trusted.
 */
export function decodeLog(value: unknown): DecodedLog | null {
  if (!isObject(value) || value.v !== LOG_VERSION) return null;
  if (!Array.isArray(value.events)) return null;
  if (value.truncated !== undefined && value.truncated !== true) return null;
  const events: TimedEvent[] = [];
  let at = 0;
  for (const entry of value.events) {
    if (!Array.isArray(entry)) return null;
    const [dt, code, ...args] = entry as unknown[];
    if (!isCount(dt) || typeof code !== "string") return null;
    const event = decodeEvent(code, args);
    if (event === null) return null;
    at += dt;
    events.push({ at, event });
  }
  return { events, truncated: value.truncated === true };
}

function decodeEvent(code: string, args: unknown[]): PlayEvent | null {
  const action = (action: GameAction): PlayEvent => ({
    kind: "action",
    action,
  });
  const [first, second] = args;
  switch (`${code}/${args.length}`) {
    case "h/0":
      return { kind: "hint" };
    case "p/0":
      return { kind: "pause" };
    case "r/1":
      return isCount(first) ? { kind: "resume", pausedMs: first } : null;
    case "s/2":
      return isCount(first) && isCount(second)
        ? action({ type: "SELECT_CELL", row: first, col: second })
        : null;
    case "d/0":
      return action({ type: "DESELECT" });
    case "v/1":
      return isCount(first)
        ? action({ type: "SET_VALUE", value: first })
        : null;
    case "x/0":
      return action({ type: "CLEAR_CELL" });
    case "c/1":
      return isCount(first)
        ? action({ type: "TOGGLE_CANDIDATE", value: first })
        : null;
    case "e/0":
      return action({ type: "CLEAR_CANDIDATES" });
    case "m/1":
      return first === "answer" || first === "candidate"
        ? action({ type: "SET_INPUT_MODE", mode: first })
        : null;
    case "u/0":
      return action({ type: "UNDO" });
    case "a/1":
      // The player's reducer checks the action's type, and the replay checks
      // what the reducer makes of it.
      return isObject(first) && typeof first.type === "string"
        ? action(first as unknown as GameAction)
        : null;
    default:
      return null;
  }
}

/** Whether `value` is a whole number, 0 or more. */
function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
