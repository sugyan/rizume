import type { Difficulty, PuzzleResult } from "skyscrapers-player";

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

/** A tier's display name: its id, capitalized. */
export function tierName(tier: string): string {
  return tier.charAt(0).toUpperCase() + tier.slice(1);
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
export function skyscrapersPuzzles(daily: Daily): DailyPuzzle[] {
  return daily.puzzles
    .filter((p) => p.genre === "skyscrapers")
    .sort(
      (a, b) =>
        tierOrder(a.tier) - tierOrder(b.tier) ||
        a.n - b.n ||
        a.tier.localeCompare(b.tier),
    );
}

/** A `YYYY-MM-DD` date in words, such as "Wednesday, December 9, 2026". */
export function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  // Format at noon UTC, read back in UTC, so the reader's time zone can't
  // move it to another day.
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(Date.UTC(year, month - 1, day, 12));
}

/** How long until `ms` milliseconds have passed, such as "3h 05m". */
export function formatCountdown(ms: number): string {
  const minutes = Math.ceil(ms / 60_000);
  if (minutes <= 1) return "less than a minute";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}h ${String(rest).padStart(2, "0")}m` : `${rest}m`;
}

/**
 * When the next day's puzzles come out, in the reader's time of day, such as
 * "9:00 AM": the day starts at midnight UTC (docs/design.md, 5.3). `timeZone`
 * is the reader's unless given.
 */
export function formatDayStart(now: number, timeZone?: string): string {
  const date = new Date(now);
  const next = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
  );
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(next);
}
