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
 * | `a`  | An action                | the action's JSON    |
 * | `h`  | The player asked a hint  |                      |
 * | `p`  | The timer paused         |                      |
 * | `r`  | The timer resumed        | the pause's length   |
 *
 * A genre's frequent actions have short codes of its own, in the file here
 * that is named after it. Its rare ones, such as a reset, a check or a hint
 * that is applied, keep their JSON, and so does a later action of its player
 * that gets no code. A log too long for the Worker keeps its first events and
 * says `"truncated": true`.
 */

/** The version of the stored form that this module writes. */
export const LOG_VERSION = 1;

/**
 * The longest stored log, in bytes of JSON: `MAX_LOG_BYTES` in
 * crates/core/src/play.rs.
 */
export const MAX_LOG_BYTES = 64 * 1024;

/** The short codes of a genre's frequent actions. */
export interface ActionCodes<Action> {
  /** The action's code and arguments, or null if it has no short code. */
  encode: (action: Action) => unknown[] | null;
  /** The action of a code and its arguments, or null if they make none. */
  decode: (code: string, args: unknown[]) => Action | null;
}

/** Something that happened during a play. */
export type PlayEvent<Action> =
  /** An action that reached the player's reducer. */
  | { kind: "action"; action: Action }
  /** The player asked for a hint. What came of it follows as actions. */
  | { kind: "hint" }
  /** The timer paused, since the page was hidden or lost focus. */
  | { kind: "pause" }
  /** The timer resumed after a pause of `pausedMs`, which the play's time leaves out. */
  | { kind: "resume"; pausedMs: number };

/** An event, and when it happened: milliseconds on the play's timer. */
export interface TimedEvent<Action> {
  at: number;
  event: PlayEvent<Action>;
}

/** A log in its stored form. */
export interface StoredLog {
  v: typeof LOG_VERSION;
  events: unknown[][];
  /** Present when the log was too long to keep whole. */
  truncated?: true;
}

/** An event's code and arguments. */
function encodeEvent<Action>(
  event: PlayEvent<Action>,
  codes: ActionCodes<Action>,
): unknown[] {
  switch (event.kind) {
    case "hint":
      return ["h"];
    case "pause":
      return ["p"];
    case "resume":
      return ["r", event.pausedMs];
    case "action":
      return codes.encode(event.action) ?? ["a", event.action];
  }
}

/**
 * The stored form of `events`, which are in the order they happened, with the
 * genre's `codes`. If the whole log is longer than `maxBytes` of JSON, it
 * keeps the first events that fit.
 */
export function encodeLog<Action>(
  events: readonly TimedEvent<Action>[],
  codes: ActionCodes<Action>,
  maxBytes: number = MAX_LOG_BYTES,
): StoredLog {
  let previous = 0;
  const encoded = events.map(({ at, event }) => {
    const dt = at - previous;
    previous = at;
    return [dt, ...encodeEvent(event, codes)];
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
export interface DecodedLog<Action> {
  events: TimedEvent<Action>[];
  truncated: boolean;
}

/**
 * Reads a log that `encodeLog` wrote with the same `codes`, or returns null
 * if `value` isn't one. The log comes from the API, so it is checked rather
 * than trusted.
 */
export function decodeLog<Action>(
  value: unknown,
  codes: ActionCodes<Action>,
): DecodedLog<Action> | null {
  if (!isObject(value) || value.v !== LOG_VERSION) return null;
  if (!Array.isArray(value.events)) return null;
  if (value.truncated !== undefined && value.truncated !== true) return null;
  const events: TimedEvent<Action>[] = [];
  let at = 0;
  for (const entry of value.events) {
    if (!Array.isArray(entry)) return null;
    const [dt, code, ...args] = entry as unknown[];
    if (!isCount(dt) || typeof code !== "string") return null;
    const event = decodeEvent(code, args, codes);
    if (event === null) return null;
    at += dt;
    events.push({ at, event });
  }
  return { events, truncated: value.truncated === true };
}

function decodeEvent<Action>(
  code: string,
  args: unknown[],
  codes: ActionCodes<Action>,
): PlayEvent<Action> | null {
  const [first] = args;
  switch (`${code}/${args.length}`) {
    case "h/0":
      return { kind: "hint" };
    case "p/0":
      return { kind: "pause" };
    case "r/1":
      return isCount(first) ? { kind: "resume", pausedMs: first } : null;
    case "a/1":
      // The player's reducer checks the action's type, and the replay checks
      // what the reducer makes of it.
      return isObject(first) && typeof first.type === "string"
        ? { kind: "action", action: first as Action }
        : null;
    default: {
      const action = codes.decode(code, args);
      return action === null ? null : { kind: "action", action };
    }
  }
}

/** Whether `value` is a whole number, 0 or more. */
export function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
