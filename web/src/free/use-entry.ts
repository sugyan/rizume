/**
 * Free play keeps the puzzle that it makes in the query string, so a reload or a
 * shared link brings it back (docs/design.md, 3.4). Once the puzzle is stored, its
 * own address takes the place of that.
 */
import { useEffect, useState } from "react";
import { puzzlePath, type Genre } from "../routes";
import { parseSearch, searchFor, type Recipe } from "./kind";

/**
 * The puzzle that the address bar names, or null. `key` changes when Back or
 * Forward changes the puzzle, to remount what reads its first puzzle only once.
 */
export function useEntry(genre: Genre): { key: number; recipe: Recipe | null } {
  const [entry, setEntry] = useState(() => ({
    key: 0,
    path: window.location.pathname,
    recipe: parseSearch(genre, window.location.search),
  }));
  useEffect(() => {
    const onPopState = () => {
      // Forward leads to a puzzle that was stored, which has another page.
      if (window.location.pathname !== entry.path) {
        window.location.reload();
        return;
      }
      setEntry(({ key, path }) => ({
        key: key + 1,
        path,
        recipe: parseSearch(genre, window.location.search),
      }));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [genre, entry.path]);
  return entry;
}

/**
 * Shows `recipe` in the address bar, or the form where it is null. A puzzle that
 * the address bar asked for keeps its history entry: it may ask for a kind that
 * the genre doesn't offer.
 */
export function showRecipe(genre: Genre, recipe: Recipe | null): void {
  const { pathname, search } = window.location;
  const url = pathname + (recipe ? searchFor(genre, recipe) : "");
  if (recipe && parseSearch(genre, search)) {
    window.history.replaceState({}, "", url);
  } else {
    window.history.pushState({}, "", url);
  }
}

/** Gives the page the address of the puzzle on it, which is stored now. */
export function showStored(genre: Genre, id: string): void {
  window.history.replaceState({}, "", puzzlePath(genre, id));
}
