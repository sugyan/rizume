import type { Difficulty, PuzzleResult } from "skyscrapers-player";
import type { Dictionary } from "./i18n/en";

/**
 * One daily puzzle from `GET /api/daily` (docs/design.md, section 5.4). For
 * Skyscrapers, `puzzle` is the `puzzle` field of the generator's
 * `PuzzleResult`. The API doesn't send the solution: the page gets it from
 * the engine's solver (`solvePuzzle`).
 */
export interface DailyPuzzle {
  genre: string;
  tier: string;
  n: number;
  difficulty: Difficulty;
  puzzle: PuzzleResult["puzzle"];
}

/** A date's puzzles, every genre and tier. */
export interface Daily {
  /** `YYYY-MM-DD` in the site's day. */
  date: string;
  /** When the date ends and the next one's puzzles come out, epoch ms. */
  endsAt: number;
  /** The nearest earlier date with puzzles, or null if there is none. */
  previous: string | null;
  /** The nearest later date with puzzles that are out, or null. */
  next: string | null;
  puzzles: DailyPuzzle[];
}

export type DailyResult =
  | { status: "ok"; daily: Daily }
  /** The date hasn't begun yet, so its puzzles are secret. */
  | { status: "not-published" }
  | { status: "not-found" }
  | { status: "error"; message: string };

/**
 * Fetches a date's puzzles, or today's when `date` is null. Never throws for
 * an HTTP error; a network error or an abort rejects as `fetch` does.
 */
export async function fetchDaily(
  date: string | null,
  signal?: AbortSignal,
): Promise<DailyResult> {
  const url = date === null ? "/api/daily" : `/api/daily/${date}`;
  const response = await fetch(url, { signal });
  if (response.ok) {
    return { status: "ok", daily: (await response.json()) as Daily };
  }
  const body: unknown = await response.json().catch(() => null);
  const error = (body as { error?: { code?: string; message?: string } })
    ?.error;
  if (response.status === 404) {
    return error?.code === "not_published"
      ? { status: "not-published" }
      : { status: "not-found" };
  }
  return {
    status: "error",
    message: error?.message ?? `HTTP ${response.status}`,
  };
}

/** The Skyscrapers tiers, in the order a day lists them. */
const SKYSCRAPERS_TIERS = ["beginner", "intermediate", "advanced"];

/**
 * What a page shows for an id, from `names`: the id itself, capitalized, if
 * the dictionary doesn't know it yet.
 */
function nameOf(names: Record<string, string>, id: string): string {
  return Object.hasOwn(names, id)
    ? names[id]
    : id.charAt(0).toUpperCase() + id.slice(1);
}

/** A tier's display name. */
export function tierName(tier: string, t: Dictionary): string {
  return nameOf(t.tiers, tier);
}

/** A difficulty's display name. */
export function difficultyName(difficulty: string, t: Dictionary): string {
  return nameOf(t.difficulties, difficulty);
}

/**
 * Where a Skyscrapers tier comes in a day's list: easiest first, and tiers
 * this page doesn't know yet last.
 */
export function tierOrder(tier: string): number {
  const index = SKYSCRAPERS_TIERS.indexOf(tier);
  return index === -1 ? SKYSCRAPERS_TIERS.length : index;
}

/**
 * A day's Skyscrapers puzzles, easiest tier first. Tiers this page doesn't
 * know yet come last, smallest board first.
 */
export function skyscrapersPuzzles<
  P extends Pick<DailyPuzzle, "genre" | "tier" | "n">,
>(day: { puzzles: readonly P[] }): P[] {
  return day.puzzles
    .filter((p) => p.genre === "skyscrapers")
    .sort(
      (a, b) =>
        tierOrder(a.tier) - tierOrder(b.tier) ||
        a.n - b.n ||
        a.tier.localeCompare(b.tier),
    );
}

/** How long until `ms` milliseconds have passed, such as "3h 05m". */
export function formatCountdown(ms: number, t: Dictionary): string {
  const minutes = Math.ceil(ms / 60_000);
  if (minutes <= 1) return t.countdown.underAMinute;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? t.countdown.hours(hours, rest) : t.countdown.minutes(rest);
}

/**
 * When the next day's puzzles come out, in the reader's time of day, such as
 * "9:00 AM" in English: the day starts at midnight UTC (docs/design.md, 5.3).
 * `timeZone` is the reader's unless given.
 */
export function formatDayStart(
  now: number,
  language: string,
  timeZone?: string,
): string {
  const date = new Date(now);
  const next = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
  );
  return new Intl.DateTimeFormat(language, {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(next);
}
