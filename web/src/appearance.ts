/**
 * Light and dark pages (docs/design.md, 3.3). The visitor picks at /settings,
 * or leaves it to their system. A dark page has the class `dark` on <html>,
 * which is what `dark:` utilities look for, the player's too (index.css).
 *
 * The first paint comes before this code runs, so a script in index.html has
 * already set the class by the same rules. appearance.test.ts checks that the
 * two agree.
 */
import { useSyncExternalStore } from "react";

/** What the visitor can pick. "system" follows their system. */
export const APPEARANCES = ["system", "light", "dark"] as const;
export type Appearance = (typeof APPEARANCES)[number];

/** Where the browser keeps the visitor's pick, unless it is "system". */
const STORAGE_KEY = "appearance";
const SYSTEM_IS_DARK = "(prefers-color-scheme: dark)";

/** The page's background, for browsers that color their own bars with it. */
export const THEME_COLORS = { light: "#ffffff", dark: "#0f172a" };

/** The pick that the browser's `stored` text stands for. */
export function parseAppearance(stored: string | null): Appearance {
  return stored === "light" || stored === "dark" ? stored : "system";
}

/** Whether pages are dark for a pick, on a system that is dark or isn't. */
export function isDark(appearance: Appearance, systemIsDark: boolean): boolean {
  return appearance === "system" ? systemIsDark : appearance === "dark";
}

let current: Appearance = "system";
const listeners = new Set<() => void>();

/** The pick the browser keeps, if the page may read it. */
function storedAppearance(): Appearance {
  try {
    return parseAppearance(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage can be blocked, as in some private windows. A pick then lasts
    // as long as the page.
    return current;
  }
}

/** Shows the page as `appearance` says. */
function show(appearance: Appearance): void {
  current = appearance;
  const dark = isDark(appearance, window.matchMedia(SYSTEM_IS_DARK).matches);
  document.documentElement.classList.toggle("dark", dark);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? THEME_COLORS.dark : THEME_COLORS.light);
  for (const listener of listeners) listener();
}

/** Shows pages as the visitor picks from now on, and keeps the pick. */
export function pickAppearance(appearance: Appearance): void {
  try {
    if (appearance === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, appearance);
  } catch {
    // As in storedAppearance.
  }
  show(appearance);
}

/**
 * Shows the page as the visitor picked, and again whenever that may have
 * changed: when the system changes, when they pick in another tab, and when
 * the Back button brings back a page that the browser kept as it was.
 */
export function followAppearance(): void {
  const update = () => show(storedAppearance());
  update();
  window.matchMedia(SYSTEM_IS_DARK).addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener("pageshow", update);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** What the visitor picked. Re-renders when that changes. */
export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, () => current);
}

/** What the visitor picked, as the `theme` of guchopa-player's components. */
export function useGuchopaTheme(): "auto" | "light" | "dark" {
  const appearance = useAppearance();
  return appearance === "system" ? "auto" : appearance;
}
