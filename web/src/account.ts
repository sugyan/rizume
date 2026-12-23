/**
 * Who the visitor is, and logging in and out (docs/design.md, sections 4 and
 * 8). The session cookie is HttpOnly, so the page learns who the visitor is
 * from `GET /api/me`.
 */

/** A login linked to the visitor's user. */
export interface Identity {
  /** Where the login comes from: "atproto" for Bluesky. */
  provider: string;
  /** The account's id there: the DID for Bluesky. */
  subject: string;
  /** The Bluesky handle, or null if it didn't verify at the last login. */
  handle: string | null;
}

/** How the visitor's name shows to others (6.7). */
export interface Shown {
  /**
   * Whether others see the visitor's name and icon. Null until the visitor
   * chooses, and others see Anonymous until then.
   */
  showName: boolean | null;
  /** The id others know the visitor by, or null until they choose. */
  publicId: string | null;
}

/**
 * `GET /api/me`: the visitor's user, the logins linked to it, and what others
 * see of the visitor.
 */
export interface Me extends Shown {
  uid: string;
  identities: Identity[];
  /**
   * Whether others can watch the visitor's replays. Null until the visitor
   * chooses, and only they can until then.
   */
  showReplays: boolean | null;
}

/** Fetches who the visitor is. Rejects on an HTTP or network error. */
export async function fetchMe(signal?: AbortSignal): Promise<Me> {
  const response = await fetch("/api/me", { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as Me;
}

/** The visitor's Bluesky account, or null if they didn't log in with one. */
export function blueskyAccount(me: Me): Identity | null {
  return me.identities.find((i) => i.provider === "atproto") ?? null;
}

/**
 * The name to show for a visitor who logged in with Bluesky, or null for one
 * who didn't: the handle, or the DID when the handle didn't verify.
 */
export function accountName(me: Me): string | null {
  const bluesky = blueskyAccount(me);
  if (bluesky === null) return null;
  return bluesky.handle === null ? bluesky.subject : `@${bluesky.handle}`;
}

/** Saves one of the visitor's settings, and returns what the Worker answers. */
async function saveSetting(setting: Partial<Me>): Promise<unknown> {
  const response = await fetch("/api/me/settings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(setting),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * Shows the visitor's name and icon to others, or hides them, and returns
 * what others see from now on. Rejects on an HTTP or network error.
 */
export async function saveShowName(showName: boolean): Promise<Shown> {
  return (await saveSetting({ showName })) as Shown;
}

/**
 * Lets others watch the visitor's replays, or keeps them to the visitor, and
 * returns which it is from now on. Rejects on an HTTP or network error.
 */
export async function saveShowReplays(
  showReplays: boolean,
): Promise<Pick<Me, "showReplays">> {
  return (await saveSetting({ showReplays })) as Pick<Me, "showReplays">;
}

/**
 * Logs out. The Worker gives this browser a new anonymous user; the old one
 * stays linked to the login, so logging in again brings it back.
 */
export async function logOut(): Promise<void> {
  const response = await fetch("/oauth/logout", { method: "POST" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

/** The longest `returnTo` that {@link safeReturnTo} keeps, in UTF-8 bytes. */
const MAX_RETURN_TO_BYTES = 1024;

/**
 * `path` if it is a path on this site that a page can have, or else "/". The
 * Worker applies the same rule (`return_to` in crates/core/src/login.rs), and
 * the page applies it too, so that a link built from the query string can't
 * lead off the site.
 */
export function safeReturnTo(path: string | null): string {
  if (
    path === null ||
    new TextEncoder().encode(path).length > MAX_RETURN_TO_BYTES ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("\\") ||
    /\p{Cc}/u.test(path) ||
    // The Worker's own paths (`run_worker_first` in wrangler.toml).
    /^\/(api|oauth)([/?#]|$)/.test(path)
  ) {
    return "/";
  }
  return path;
}

/** The login page's path, coming back to `returnTo` after the login. */
export function loginPath(returnTo: string): string {
  return returnTo === "/"
    ? "/login"
    : `/login?${new URLSearchParams({ returnTo })}`;
}

/** Why a login didn't finish, as the Worker reports it in `/login?error=…`. */
export type LoginError =
  /** No account was found for the handle the player typed. */
  | "handle"
  /** The player said no on Bluesky's page. */
  | "cancelled"
  /** Anything else. */
  | "failed";

/** What the login page's query string says. */
export interface LoginSearch {
  error: LoginError | null;
  /** What the player typed last time, to fill in the field again. */
  handle: string;
  /** Where to go after logging in, checked with {@link safeReturnTo}. */
  returnTo: string;
}

/**
 * Reads the login page's query string. The Worker sends the browser back to
 * the page with `error`, `handle` and `returnTo` when a login doesn't finish.
 */
export function parseLoginSearch(search: string): LoginSearch {
  const params = new URLSearchParams(search);
  const error = params.get("error");
  return {
    error:
      error === null
        ? null
        : error === "handle" || error === "cancelled"
          ? error
          : "failed",
    handle: params.get("handle") ?? "",
    returnTo: safeReturnTo(params.get("returnTo")),
  };
}
