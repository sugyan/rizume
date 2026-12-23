/**
 * The site's pages and their paths (docs/design.md, section 3). Each page is
 * its own document: links between pages load a new page, and free play
 * changes only the query string, so the path is read once, when the page
 * loads.
 */
export type Route =
  | { page: "home" }
  /** A day's Skyscrapers puzzles. `date` is null for today's, at /skyscrapers. */
  | { page: "skyscrapers-day"; date: string | null }
  /** One daily Skyscrapers puzzle. */
  | { page: "skyscrapers-daily"; date: string; tier: string }
  /** Past days' Skyscrapers puzzles. The query string says from which day. */
  | { page: "skyscrapers-archive" }
  | { page: "skyscrapers-free-play" }
  | { page: "guchopa-free-play" }
  /** Logging in with Bluesky. The Worker's paths are under /oauth. */
  | { page: "login" }
  /** The visitor's records: their streak and latest plays. */
  | { page: "me" }
  /** A player's records, as others see them. */
  | { page: "player"; id: string }
  /** The visitor's settings. */
  | { page: "settings" }
  | { page: "not-found" };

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

/** Whether `text` can be a tier's id or a player's: a lowercase slug. */
function isSlug(text: string): boolean {
  return /^[a-z0-9-]+$/.test(text);
}

/** The route of a path that `canonical` returned, or null if none. */
function match(path: string): Route | null {
  if (path === "/") return { page: "home" };
  if (path === "/login") return { page: "login" };
  if (path === "/me") return { page: "me" };
  if (path === "/settings") return { page: "settings" };
  if (path === "/guchopa/free") return { page: "guchopa-free-play" };
  const [top, ...rest] = path.slice(1).split("/");
  if (top === "players") {
    return rest.length === 1 && isSlug(rest[0])
      ? { page: "player", id: rest[0] }
      : null;
  }
  if (top !== "skyscrapers") return null;
  if (rest.length === 0) return { page: "skyscrapers-day", date: null };
  if (rest.length === 1 && rest[0] === "free") {
    return { page: "skyscrapers-free-play" };
  }
  if (rest.length === 1 && rest[0] === "archive") {
    return { page: "skyscrapers-archive" };
  }
  const [date, tier, ...more] = rest;
  if (!isDate(date) || more.length > 0) return null;
  if (tier === undefined) return { page: "skyscrapers-day", date };
  return isSlug(tier) ? { page: "skyscrapers-daily", date, tier } : null;
}

/** `pathname` without trailing slashes, as links to its page have it. */
function canonical(pathname: string): string {
  const path = pathname.replace(/\/+$/, "") || "/";
  // Guchopa's own path is kept for its daily puzzles. Until there are any, it
  // leads to free play.
  return path === "/guchopa" ? "/guchopa/free" : path;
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

/** The path of a day's Skyscrapers puzzles. */
export function dayPath(date: string): string {
  return `/skyscrapers/${date}`;
}

/** The path of one daily Skyscrapers puzzle. */
export function dailyPath(date: string, tier: string): string {
  return `/skyscrapers/${date}/${tier}`;
}

/**
 * The path of the page of past Skyscrapers puzzles that starts at the date
 * `to` and goes back, or at today without it.
 */
export function archivePath(to?: string): string {
  return `/skyscrapers/archive${to === undefined ? "" : `?to=${to}`}`;
}

/** The path of a player's page. `id` is the id others know the player by. */
export function playerPath(id: string): string {
  return `/players/${id}`;
}
