import type { Difficulty } from "../players/skyscrapers";
import type { Dictionary } from "./i18n/en";
import { GENRES } from "./routes";

/**
 * One daily puzzle from `GET /api/daily` (docs/design.md, section 5.4).
 * `puzzle` is in the genre engine's own shape, which only the genre's page
 * reads. The API doesn't send the solution: that page gets it from the
 * engine's solver.
 */
export interface DailyPuzzle {
  genre: string;
  tier: string;
  n: number;
  difficulty: Difficulty;
  puzzle: unknown;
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

/** The tiers, in the order a day lists them. */
const TIERS = ["beginner", "intermediate", "advanced"];

/**
 * What a page shows for an id, from `names`: the id itself, capitalized, if
 * the dictionary doesn't know it yet.
 */
function nameOf(names: Record<string, string>, id: string): string {
  return Object.hasOwn(names, id)
    ? names[id]
    : id.charAt(0).toUpperCase() + id.slice(1);
}

/** A genre's display name. */
export function genreName(genre: string, t: Dictionary): string {
  return nameOf(t.genres, genre);
}

/** A tier's display name. */
export function tierName(tier: string, t: Dictionary): string {
  return nameOf(t.tiers, tier);
}

/** A difficulty's display name. */
export function difficultyName(difficulty: string, t: Dictionary): string {
  return nameOf(t.difficulties, difficulty);
}

/** Where `id` comes in `order`. Ids it doesn't know yet come last. */
function orderIn(order: readonly string[], id: string): number {
  const index = order.indexOf(id);
  return index === -1 ? order.length : index;
}

/** `known` ids in their order, and then the `others` that aren't among them. */
function allOf(known: readonly string[], others: readonly string[]): string[] {
  return [...new Set([...known, ...[...others].sort()])];
}

/** The site's genres, in its order, and then any others that `items` have. */
export function allGenres(items: readonly { genre: string }[]): string[] {
  return allOf(
    GENRES,
    items.map(({ genre }) => genre),
  );
}

/** The site's tiers, easiest first, and then any others that `items` have. */
export function allTiers(items: readonly { tier: string }[]): string[] {
  return allOf(
    TIERS,
    items.map(({ tier }) => tier),
  );
}

/** Where a genre comes in the site's lists. */
export function genreOrder(genre: string): number {
  return orderIn(GENRES, genre);
}

/** Where a tier comes in a day's list: easiest first. */
export function tierOrder(tier: string): number {
  return orderIn(TIERS, tier);
}

/**
 * Sorts puzzles by tier, easiest first. Tiers this page doesn't know yet come
 * last, smallest board first.
 */
function byTier(
  a: Pick<DailyPuzzle, "tier" | "n">,
  b: Pick<DailyPuzzle, "tier" | "n">,
): number {
  return (
    tierOrder(a.tier) - tierOrder(b.tier) ||
    a.n - b.n ||
    a.tier.localeCompare(b.tier)
  );
}

/** A day's puzzles of a genre, in the order of `byTier`. */
export function puzzlesOf<P extends Pick<DailyPuzzle, "genre" | "tier" | "n">>(
  genre: string,
  day: { puzzles: readonly P[] },
): P[] {
  return day.puzzles.filter((p) => p.genre === genre).sort(byTier);
}

/** The tiers of these puzzles, each once, in the order of `byTier`. */
export function tiersOf(
  puzzles: readonly Pick<DailyPuzzle, "tier" | "n">[],
): string[] {
  return [...new Set([...puzzles].sort(byTier).map((p) => p.tier))];
}

/**
 * What to play after a puzzle of `genre`: the day's first puzzle that isn't
 * `solved`, from the same genre as long as it has one. Undefined once the
 * whole day is solved.
 */
export function nextPuzzle(
  genre: string,
  day: Pick<Daily, "puzzles">,
  solved: readonly Pick<DailyPuzzle, "genre" | "tier">[],
): DailyPuzzle | undefined {
  return [genre, ...GENRES.filter((other) => other !== genre)]
    .flatMap((genre) => puzzlesOf(genre, day))
    .find((p) => !solved.some((s) => s.genre === p.genre && s.tier === p.tier));
}

/** How long until `ms` milliseconds have passed, such as "3h 05m". */
export function formatCountdown(ms: number, t: Dictionary): string {
  const minutes = Math.ceil(ms / 60_000);
  if (minutes <= 1) return t.countdown.underAMinute;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? t.countdown.hours(hours, rest) : t.countdown.minutes(rest);
}

/** The date in the site's day, which starts at midnight UTC, `YYYY-MM-DD`. */
export function siteDate(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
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
