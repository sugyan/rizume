/**
 * The language pages show, and its dictionary (docs/design.md, 3.5). The URL
 * never names a language: each visitor gets their own.
 */
import { en, type Dictionary } from "./en";

/**
 * The languages the site offers. The first is the one a visitor gets when
 * nothing else picks one.
 */
export const LANGUAGES = ["en"] as const;
export type Language = (typeof LANGUAGES)[number];

const DICTIONARIES: Record<Language, Dictionary> = { en };

/** Where the browser keeps the language the visitor picked last. */
const STORAGE_KEY = "language";

/**
 * The language to show, of those `offered`: the one the visitor `picked`, or
 * else the first of the browser's `preferred` languages, or else the first
 * one offered. A browser language counts by its primary subtag, so "ja-JP"
 * is "ja".
 */
export function pickLanguage<L extends string>(
  offered: readonly [L, ...L[]],
  picked: string | null,
  preferred: readonly string[],
): L {
  const candidates = [
    picked,
    ...preferred.map((tag) => tag.split("-")[0].toLowerCase()),
  ];
  for (const candidate of candidates) {
    const language = offered.find((offer) => offer === candidate);
    if (language !== undefined) return language;
  }
  return offered[0];
}

/** The language the visitor picked last, if the page may read it. */
function pickedLanguage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked, as in some private windows.
    return null;
  }
}

let current: Language | undefined;

/** The language pages show, picked once per page load. */
export function currentLanguage(): Language {
  current ??= pickLanguage(LANGUAGES, pickedLanguage(), navigator.languages);
  return current;
}

/**
 * The language pages show. Components call it as a hook, at the top, so that
 * they can follow a change of language.
 */
export function useLanguage(): Language {
  return currentLanguage();
}

/** The dictionary of the language pages show. Call it as a hook. */
export function useText(): Dictionary {
  return DICTIONARIES[currentLanguage()];
}
