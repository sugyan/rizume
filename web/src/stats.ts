/**
 * How many people come and play, for the site's owner (docs/design.md,
 * sections 6.8 and 8).
 */
import { siteDate } from "./daily";
import { apiError } from "./plays";

/** How many people solved a daily puzzle on a day. */
export interface DayPlayers {
  players: number;
  /** How many of them had never solved one before. */
  newPlayers: number;
}

/** How many people did in a span of days, each counted once. */
export interface Span extends DayPlayers {
  /** How many puzzles they solved. */
  plays: number;
  /** How many people did in the span before it, or null if nobody counted. */
  before: number | null;
}

/** The plays of a genre and tier. */
export interface PuzzleStats {
  genre: string;
  tier: string;
  plays: number;
  /** How many of them used a hint or a check. */
  helped: number;
  /** The median of their times, to a few seconds. */
  medianMs: number | null;
}

/** How many people did something in the days covered, each counted once. */
export interface People {
  /** On each of the days, the earliest first. */
  days: number[];
  /** In the last 7. */
  week: number;
  /** In all of them. */
  month: number;
}

/** The visitors who came from one site. */
export interface SiteVisitors {
  /** Its host. Null for those who followed no link, or nobody knows. */
  site: string | null;
  visitors: number;
  /** How many of them solved a puzzle of these days. */
  players: number;
}

/** The starts of the puzzles of a genre and tier. */
export interface PuzzleStarts {
  genre: string;
  tier: string;
  starts: number;
  /** How many of them led to a play. */
  solved: number;
}

/** `GET /api/admin/stats`. */
export interface Stats {
  /** The first of the days covered. */
  from: string;
  /** The last one, today. */
  to: string;
  players: {
    /** Each of the days covered, the earliest first. */
    days: DayPlayers[];
    today: Span;
    week: Span;
    /** All of the days covered. */
    month: Span;
    /** How many people of `month` have logged in. */
    loggedIn: number;
    /** How many people played on one day only, on two days, and so on. */
    daysPlayed: number[];
  };
  /** The people who opened the site. */
  visitors: People;
  /** The people who started a daily puzzle. */
  starters: People;
  /** The first day on which the site counted visitors, or null before it. */
  visitsSince: string | null;
  /**
   * Where the visitors of the last 7 days came from, those with the most
   * first, `SITES_LIMIT` sites at most. Someone can be in several.
   */
  sites: SiteVisitors[];
  /** The puzzles of the last 7 days. One that nobody solved isn't there. */
  puzzles: PuzzleStats[];
  /** Likewise the starts, without the puzzles that nobody started. */
  starts: PuzzleStarts[];
}

/** `SITES_LIMIT` in crates/server/src/admin.rs. */
export const SITES_LIMIT = 20;

/**
 * Fetches the numbers. Resolves to null for a visitor who may not see them,
 * and rejects on any other HTTP or network error.
 */
export async function fetchStats(signal?: AbortSignal): Promise<Stats | null> {
  const response = await fetch("/api/admin/stats", { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error((await apiError(response)).message);
  return (await response.json()) as Stats;
}

/** The date `days` days after `date`. */
export function daysAfter(date: string, days: number): string {
  return siteDate(Date.parse(date) + days * 24 * 60 * 60 * 1000);
}

/**
 * Where a chart whose largest value is `max` has its lines: at 0 and at up to
 * four round numbers above it, the last of which is `max` or more.
 */
export function ticks(max: number): number[] {
  let step = 1;
  while (step * 4 < max) {
    // 1, 2, 5, 10, 20, 50, and so on.
    step *= String(step).startsWith("2") ? 2.5 : 2;
  }
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/** People who played on `from` to `to` days. The last row has no end. */
export interface HowOften {
  from: number;
  to: number | null;
  players: number;
}

/** `daysPlayed` in a few rows, from people who came once to regulars. */
export function howOften(daysPlayed: readonly number[]): HowOften[] {
  const starts = [1, 2, 4, 8, 15];
  return starts.map((from, i) => {
    const next: number | undefined = starts[i + 1];
    return {
      from,
      to: next === undefined ? null : next - 1,
      players: daysPlayed
        .slice(from - 1, next === undefined ? undefined : next - 1)
        .reduce((sum, players) => sum + players, 0),
    };
  });
}
