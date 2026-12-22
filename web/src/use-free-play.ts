/**
 * Free play keeps its puzzle in the query string, so a reload or a shared
 * link brings the puzzle back (docs/design.md, section 3). It changes the
 * query string without loading a page.
 */
import { useEffect, useState } from "react";

/**
 * The puzzle that the address bar names, as `parse` reads it from the query
 * string. `key` changes when Back or Forward changes the puzzle, to remount an
 * app that reads its first puzzle only once.
 */
export function useFreePlayEntry<R>(parse: (search: string) => R | null): {
  key: number;
  request: R | null;
} {
  const [entry, setEntry] = useState(() => ({
    key: 0,
    request: parse(window.location.search),
  }));
  useEffect(() => {
    const onPopState = () =>
      setEntry(({ key }) => ({
        key: key + 1,
        request: parse(window.location.search),
      }));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [parse]);
  return entry;
}

/** This page's address with the query string `search`. */
function withSearch(search: string): URL {
  const url = new URL(window.location.href);
  url.search = search;
  return url;
}

/** Puts `search` in the address bar as a new history entry. */
export function pushSearch(search: string): void {
  window.history.pushState({}, "", withSearch(search));
}

/** Puts `search` in the address bar in place of the query string there. */
export function replaceSearch(search: string): void {
  window.history.replaceState({}, "", withSearch(search));
}
