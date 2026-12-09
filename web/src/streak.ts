/**
 * Daily puzzles solved in this browser, and the streak they make
 * (docs/design.md, section 6.4). Until players have accounts, the browser
 * keeps them in localStorage (see use-solves.ts).
 */

/** One solved daily puzzle. */
export interface Solve {
  /** When it was solved, epoch ms. */
  at: number;
  /** Solved before its date ended. Only these count toward the streak. */
  onDate: boolean;
}

/** Solved puzzles by date (`YYYY-MM-DD`), then by `puzzleKey`. */
export type Solves = Readonly<Record<string, Readonly<Record<string, Solve>>>>;

/** The key of a day's puzzle in `Solves`, such as "skyscrapers/beginner". */
export function puzzleKey(genre: string, tier: string): string {
  return `${genre}/${tier}`;
}

/**
 * `solves` with one more solve. A puzzle keeps its first solve, unless that
 * one came after its date and the new one didn't.
 */
export function withSolve(
  solves: Solves,
  date: string,
  key: string,
  solve: Solve,
): Solves {
  const previous = solves[date]?.[key];
  if (previous && (previous.onDate || !solve.onDate)) return solves;
  return { ...solves, [date]: { ...solves[date], [key]: solve } };
}

/** Whether one of a date's puzzles was solved on that date. */
export function solvedOnDate(solves: Solves, date: string): boolean {
  return Object.values(solves[date] ?? {}).some((solve) => solve.onDate);
}

/**
 * Days in a row, up to `today`, on which one of the day's puzzles was solved
 * on that day. Today joins the streak once one of its puzzles is solved;
 * until then, the streak ends yesterday and is still alive.
 */
export function streak(solves: Solves, today: string): number {
  let date = solvedOnDate(solves, today) ? today : addDays(today, -1);
  let days = 0;
  while (solvedOnDate(solves, date)) {
    days += 1;
    date = addDays(date, -1);
  }
  return days;
}

/** A number of days in words, such as "1 day" or "3 days". */
export function formatDays(days: number): string {
  return days === 1 ? "1 day" : `${days} days`;
}

/** The `YYYY-MM-DD` date `days` days after `date`. */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

const VERSION = 1;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The stored form of `solves`. */
export function serializeSolves(solves: Solves): string {
  return JSON.stringify({ version: VERSION, solves });
}

/**
 * Reads what `serializeSolves` wrote. Anything malformed is left out, so a
 * bad stored value can't break a page.
 */
export function parseSolves(raw: string | null): Solves {
  if (raw === null) return {};
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!isObject(stored) || stored.version !== VERSION) return {};
  if (!isObject(stored.solves)) return {};
  const solves: Record<string, Record<string, Solve>> = {};
  for (const [date, day] of Object.entries(stored.solves)) {
    if (!DATE.test(date) || !isObject(day)) continue;
    for (const [key, solve] of Object.entries(day)) {
      if (
        isObject(solve) &&
        typeof solve.at === "number" &&
        typeof solve.onDate === "boolean"
      ) {
        solves[date] ??= {};
        solves[date][key] = { at: solve.at, onDate: solve.onDate };
      }
    }
  }
  return solves;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
