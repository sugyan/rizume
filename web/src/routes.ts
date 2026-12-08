/**
 * The site's pages and their paths. Each page is its own document: links
 * between pages load a new page, and free play changes only the query string,
 * so the path is read once, when the page loads.
 */
export type Page = "home" | "skyscrapers-free-play" | "not-found";

const PAGES = new Map<string, Page>([
  ["/", "home"],
  ["/skyscrapers/free", "skyscrapers-free-play"],
]);

/** Paths that show another path's page, and that path. */
const REDIRECTS = new Map<string, string>([
  // Today's Skyscrapers puzzles take this path in Phase 2 (docs/design.md,
  // section 3). Until then, the genre's page is free play.
  ["/skyscrapers", "/skyscrapers/free"],
]);

/** The path of the page that `pathname` shows, or null if there is none. */
function resolve(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const target = REDIRECTS.get(path) ?? path;
  return PAGES.has(target) ? target : null;
}

/** The page to show for `pathname`. */
export function pageFor(pathname: string): Page {
  const path = resolve(pathname);
  return (path !== null && PAGES.get(path)) || "not-found";
}

/**
 * The path the address bar should show instead of `pathname`, or null if it
 * should stay. Redirects and trailing slashes lead to a page's own path; a
 * path with no page stays as it is.
 */
export function redirectFor(pathname: string): string | null {
  const path = resolve(pathname);
  return path !== null && path !== pathname ? path : null;
}
