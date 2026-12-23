/**
 * Plays a stored play back (docs/design.md, section 6.3): what its board showed
 * at each moment, and how fast a replay goes from one to the next.
 */
import { decodeLog, type ActionCodes } from "./log";
import { isCheck, type PlayerAction } from "./recorder";

/** What a genre's board shows at one moment. */
export interface BoardState {
  /** What is on the board: another value after each action that changes it. */
  board: unknown;
  solved: boolean;
}

/** A genre's game, as its player runs it. */
export interface Game<State, Action, View extends BoardState> {
  /** The game before the first move. */
  start: State;
  reduce: (state: State, action: Action) => State;
  /**
   * What the board shows of a game, or null if it can't be shown. A log comes
   * from the browser of whoever played, so it may hold anything.
   */
  view: (state: State) => View | null;
}

/** Something to stop at: a change on the board, or a use of Check or Hint. */
export interface Moment {
  at: number;
  kind: "move" | "check" | "hint";
}

/** A play to watch. Times are whole milliseconds on the play's timer. */
export interface Playback<View> {
  /**
   * What the board showed, each from its time until the next one's. The first
   * is the board before the first move, at 0.
   */
  frames: { at: number; view: View }[];
  /** In the order they happened. */
  moments: Moment[];
  /** When it ends: the play's time, unless the log was cut short before. */
  endsAt: number;
  truncated: boolean;
}

/**
 * The playback of a stored `log` of a play that took `timeMs`, or null if the
 * log doesn't lead to a solved board, as every play's does unless it was cut
 * short.
 */
export function playBack<
  State,
  Action extends PlayerAction,
  View extends BoardState,
>(
  log: unknown,
  timeMs: number,
  codes: ActionCodes<Action>,
  { start, reduce, view: viewOf }: Game<State, Action, View>,
): Playback<View> | null {
  const decoded = decodeLog(log, codes);
  if (decoded === null) return null;
  const { events, truncated } = decoded;
  const last = events.at(-1)?.at ?? 0;
  const endsAt = truncated ? Math.min(last, timeMs) : timeMs;

  let state = start;
  let view = viewOf(state);
  if (view === null) return null;
  const frames = [{ at: 0, view }];
  const moments: Moment[] = [];
  for (const { at: loggedAt, event } of events) {
    const at = Math.min(loggedAt, endsAt);
    if (event.kind === "hint") moments.push({ at, kind: "hint" });
    if (event.kind !== "action") continue;
    let next: View | null;
    try {
      state = reduce(state, event.action);
      next = viewOf(state);
    } catch {
      // A reducer trusts its player, which never sends such an action.
      return null;
    }
    if (next === null) return null;
    if (isCheck(event.action)) moments.push({ at, kind: "check" });
    else if (next.board !== view.board) moments.push({ at, kind: "move" });
    if (!isSame(next, view)) {
      if (frames.length > 1 && frames.at(-1)?.at === at) frames.pop();
      frames.push({ at, view: next });
    }
    view = next;
  }
  return truncated || view.solved
    ? { frames, moments, endsAt, truncated }
    : null;
}

function isSame<View extends BoardState>(a: View, b: View): boolean {
  return (Object.keys(a) as (keyof View)[]).every((key) => a[key] === b[key]);
}

/** How many of `items`, which are in order, are at `at` or before it. */
function countUntil(items: readonly { at: number }[], at: number): number {
  let low = 0;
  let high = items.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (items[middle].at <= at) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** What the board shows at `at`. */
export function viewAt<View>({ frames }: Playback<View>, at: number): View {
  return frames[Math.max(countUntil(frames, at), 1) - 1].view;
}

/** What happened last at `at`, or null before the first move. */
export function momentAt(
  { moments }: Playback<unknown>,
  at: number,
): Moment | null {
  return moments[countUntil(moments, at) - 1] ?? null;
}

/** The time of the next moment after `at`, or else the end. */
export function nextStop(
  { moments, endsAt }: Playback<unknown>,
  at: number,
): number {
  return moments[countUntil(moments, at)]?.at ?? endsAt;
}

/** The time of the moment before the one that shows at `at`, or else 0. */
export function previousStop(
  { moments }: Playback<unknown>,
  at: number,
): number {
  const current = moments[countUntil(moments, at) - 1];
  if (current === undefined) return 0;
  return moments[countUntil(moments, current.at - 1) - 1]?.at ?? 0;
}

/**
 * How fast a replay can go. At 1 it takes the play's own time from one move to
 * the next, but for the long waits.
 */
export const SPEEDS = [1, 2, 4, 8, 16] as const;
export type Speed = (typeof SPEEDS)[number];

/**
 * The longest that a replay at speed 1 waits for something to happen, so that
 * nobody has to watch a player think.
 */
const LONGEST_WAIT_MS = 1500;
/** How long a replay may take at the speed it starts with. */
const USUAL_LENGTH_MS = 60_000;

/** The stretch around `at` in which nothing happens. */
function waitAt(
  { frames, moments, endsAt }: Playback<unknown>,
  at: number,
): { from: number; to: number } {
  const frame = countUntil(frames, at);
  const moment = countUntil(moments, at);
  return {
    from: Math.max(frames[frame - 1]?.at ?? 0, moments[moment - 1]?.at ?? 0),
    to: Math.min(frames[frame]?.at ?? endsAt, moments[moment]?.at ?? endsAt),
  };
}

/** Where a replay at `speed` is `ms` after it was at `at`. */
export function advance(
  playback: Playback<unknown>,
  at: number,
  ms: number,
  speed: Speed,
): number {
  let left = ms;
  while (at < playback.endsAt) {
    const { from, to } = waitAt(playback, at);
    const rate = speed * Math.max(1, (to - from) / LONGEST_WAIT_MS);
    const rest = (to - at) / rate;
    if (left < rest) return at + left * rate;
    left -= rest;
    at = to;
  }
  return playback.endsAt;
}

/** The speed to start a replay with: the slowest that isn't too long. */
export function usualSpeed(playback: Playback<unknown>): Speed {
  /** How long it takes at speed 1. */
  let length = 0;
  for (let at = 0; at < playback.endsAt;) {
    const { to } = waitAt(playback, at);
    length += Math.min(to - at, LONGEST_WAIT_MS);
    at = to;
  }
  return (
    SPEEDS.find((speed) => length / speed <= USUAL_LENGTH_MS) ??
    SPEEDS[SPEEDS.length - 1]
  );
}
