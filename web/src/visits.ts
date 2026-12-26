/**
 * What the site counts for its owner (docs/design.md, section 6.8): who opens
 * it and from where, and who starts a puzzle. Nothing on the page waits for
 * these requests, and one that fails is not sent again.
 */
import { siteDate } from "./daily";

/** Where the browser keeps the last day on which its visit was recorded. */
const STORAGE_KEY = "visited";

/**
 * How long a page waits before it records the visit. Each request that a new
 * visitor's browser sends before it has a session cookie gets one, and it
 * keeps the last, so the visit has to come after the page's first requests.
 */
export const VISIT_DELAY_MS = 3000;

/** Whether a program that opens pages on its own says so in its name. */
export function isCrawler(userAgent: string): boolean {
  // Most call themselves compatible with a browser, or link a page about
  // themselves. No browser that can run this site does either.
  return /compatible;|\+https?:|bot\/|headless|lighthouse/i.test(userAgent);
}

/**
 * The host of the site whose link led to the page, or null if it was this
 * site's own, at `ownHost`, or none. The rest of the address stays here.
 */
export function referringHost(
  referrer: string,
  ownHost: string,
): string | null {
  try {
    const { hostname } = new URL(referrer);
    return hostname === "" || hostname === ownHost ? null : hostname;
  } catch {
    // Mostly an empty text, for a visitor who followed no link.
    return null;
  }
}

/** Sends what happened, even if the visitor leaves the page meanwhile. */
async function send(path: string, body: unknown): Promise<void> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

/** The last day whose visit was recorded, if the browser kept it. */
function visitedOn(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked. Every page then sends the visit, and the Worker
    // keeps the first of the day.
    return null;
  }
}

/** Records that the visitor opened the site, on the first page of each day. */
export function recordVisit(): void {
  // Without cookies, every page would be another visitor.
  if (!navigator.cookieEnabled) return;
  if (navigator.webdriver || isCrawler(navigator.userAgent)) return;
  if (visitedOn() === siteDate(Date.now())) return;

  const referrer = referringHost(document.referrer, location.hostname);
  const record = () => {
    clearTimeout(timeout);
    document.removeEventListener("visibilitychange", recordIfLeft);
    const date = siteDate(Date.now());
    send("/api/visits", { referrer })
      .then(() => localStorage.setItem(STORAGE_KEY, date))
      .catch(() => {});
  };
  // Someone who leaves sooner has been here as well, and their next page no
  // longer knows where they came from.
  const recordIfLeft = () => {
    if (document.visibilityState === "hidden") record();
  };
  const timeout = setTimeout(record, VISIT_DELAY_MS);
  document.addEventListener("visibilitychange", recordIfLeft);
}

/** Records that the visitor started a daily puzzle. */
export function recordStart(date: string, genre: string, tier: string): void {
  send("/api/starts", { date, genre, tier }).catch(() => {});
}
