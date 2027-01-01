/** The genres, in the order the site lists them, by id (docs/design.md, 3.2). */
export const GENRES = [
  "skyscrapers",
  "zebra-loop",
  "guchopa-2",
  "guchopa-3",
] as const;
export type Genre = (typeof GENRES)[number];

/**
 * The site's pages and their paths (docs/design.md, section 3). Each page is
 * its own document: links between pages load a new page, so the path is read
 * once, when the page loads. Only free play changes the address of a loaded page
 * (src/free/use-entry.ts).
 */
export type Route =
  | { page: "home" }
  /** A day's puzzles of a genre. `date` is null for today's, at /{genre}. */
  | { page: "day"; genre: Genre; date: string | null }
  /** One daily puzzle. */
  | { page: "daily"; genre: Genre; date: string; tier: string }
  /** The replay of a play of a daily puzzle. `id` is the play's. */
  | { page: "replay"; genre: Genre; date: string; tier: string; id: string }
  /** Past days' puzzles of a genre. The query string says from which day. */
  | { page: "archive"; genre: Genre }
  | { page: "free-play"; genre: Genre }
  /** A stored puzzle of free play. */
  | { page: "free-puzzle"; genre: Genre; id: string }
  /** Logging in with Bluesky. The Worker's paths are under /oauth. */
  | { page: "login" }
  /** The visitor's records: their streak and latest plays. */
  | { page: "me" }
  /** A player's records, as others see them. */
  | { page: "player"; id: string }
  /** The visitor's settings. */
  | { page: "settings" }
  /** The privacy policy. */
  | { page: "privacy" }
  /** The terms of use. */
  | { page: "terms" }
  /** How the site is used, for its owner. Anyone else sees "not-found". */
  | { page: "admin" }
  | { page: "not-found" };

/** The site's origin: `PUBLIC_URL` in wrangler.toml. */
export const SITE_ORIGIN = "https://rizume.app";

/** Where the site was before it had a domain. The Worker still answers there. */
const FIRST_HOST = "rizume.sugyan.workers.dev";

/**
 * Where a page of the site's first address is now: the same page at the
 * site's own domain. Null for a page anywhere else, such as a preview.
 */
export function movedTo({
  hostname,
  pathname,
  search,
  hash,
}: Record<"hostname" | "pathname" | "search" | "hash", string>): string | null {
  return hostname === FIRST_HOST
    ? SITE_ORIGIN + pathname + search + hash
    : null;
}

/**
 * Whether `text` is a real date written `YYYY-MM-DD`. Whether that date's
 * puzzles are out is the API's call.
 */
export function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Whether `text` can be the id of a tier, a puzzle, a player or a play. */
function isSlug(text: string): boolean {
  return /^[a-z0-9-]+$/.test(text);
}

/** The route of a path that `canonical` returned, or null if none. */
function match(path: string): Route | null {
  if (path === "/") return { page: "home" };
  if (path === "/login") return { page: "login" };
  if (path === "/me") return { page: "me" };
  if (path === "/settings") return { page: "settings" };
  if (path === "/privacy") return { page: "privacy" };
  if (path === "/terms") return { page: "terms" };
  if (path === "/admin") return { page: "admin" };
  const [top, ...rest] = path.slice(1).split("/");
  if (top === "players") {
    return rest.length === 1 && isSlug(rest[0])
      ? { page: "player", id: rest[0] }
      : null;
  }
  const genre = GENRES.find((genre) => genre === top);
  if (genre === undefined) return null;
  if (rest.length === 0) return { page: "day", genre, date: null };
  if (rest.length === 1 && rest[0] === "free") {
    return { page: "free-play", genre };
  }
  if (rest.length === 1 && rest[0] === "archive") {
    return { page: "archive", genre };
  }
  if (rest[0] === "puzzles") {
    return rest.length === 2 && isSlug(rest[1])
      ? { page: "free-puzzle", genre, id: rest[1] }
      : null;
  }
  const [date, tier, ...more] = rest;
  if (!isDate(date)) return null;
  if (tier === undefined) return { page: "day", genre, date };
  if (!isSlug(tier)) return null;
  if (more.length === 0) return { page: "daily", genre, date, tier };
  const [replays, id] = more;
  return more.length === 2 && replays === "replays" && isSlug(id)
    ? { page: "replay", genre, date, tier, id }
    : null;
}

/** `pathname` as links to its page have it, without trailing slashes. */
function canonical(pathname: string): string {
  return (
    (pathname.replace(/\/+$/, "") || "/")
      // guchopa-2 was called guchopa before there was guchopa-3.
      .replace(/^\/guchopa(?=\/|$)/, "/guchopa-2")
  );
}

/** The page to show for `pathname`. */
export function routeFor(pathname: string): Route {
  return match(canonical(pathname)) ?? { page: "not-found" };
}

/**
 * The path the address bar should show instead of `pathname`, or null if it
 * should stay. A page's path has no trailing slash; a path with no page stays
 * as it is.
 */
export function redirectFor(pathname: string): string | null {
  const path = canonical(pathname);
  return path !== pathname && match(path) !== null ? path : null;
}

/** The path of a day's puzzles of a genre. */
export function dayPath(genre: string, date: string): string {
  return `/${genre}/${date}`;
}

/** The path of one daily puzzle. */
export function dailyPath(genre: string, date: string, tier: string): string {
  return `/${genre}/${date}/${tier}`;
}

/** The path of the replay of a play. */
export function replayPath({
  genre,
  date,
  tier,
  id,
}: {
  genre: string;
  date: string;
  tier: string;
  id: string;
}): string {
  return `${dailyPath(genre, date, tier)}/replays/${id}`;
}

/**
 * The path of the page of a genre's past puzzles that starts at the date `to`
 * and goes back, or at today without it.
 */
export function archivePath(genre: string, to?: string): string {
  return `/${genre}/archive${to === undefined ? "" : `?to=${to}`}`;
}

/** The path of a genre's free play. */
export function freePlayPath(genre: string): string {
  return `/${genre}/free`;
}

/** The path of a stored puzzle of free play. */
export function puzzlePath(genre: string, id: string): string {
  return `/${genre}/puzzles/${id}`;
}

/** The path of a player's page. `id` is the id others know the player by. */
export function playerPath(id: string): string {
  return `/players/${id}`;
}
