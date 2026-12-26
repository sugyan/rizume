/**
 * The language pages show, and its texts (docs/design.md, 3.5). The URL
 * never names a language: each visitor gets their own. The visitor picks in
 * every page's header or at /settings, or leaves it to their browser.
 */
import { useSyncExternalStore } from "react";
import { createStore } from "../store";
import type { Dictionary } from "./en";
import { ja } from "./ja";
import { english, type Texts } from "./texts";
import { translated } from "./translation";

/**
 * The languages the site offers. The first is the one a visitor gets when
 * nothing else picks one. To add one, write its texts in a folder like `ja`
 * and list it here, with its name and its texts below.
 */
export const LANGUAGES = ["en", "ja"] as const;
export type Language = (typeof LANGUAGES)[number];

/** What each language calls itself, for a reader of any. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  ja: "日本語",
};

/** A text that a language lacks shows in English. */
const TEXTS: Record<Language, Texts> = {
  en: english,
  ja: translated(english, ja),
};

/** Where the browser keeps the language the visitor picked last. */
const STORAGE_KEY = "language";

/**
 * The language to show, of those `offered`: the one the visitor `picked`, or
 * else the first of the browser's `preferred` languages, or else the first
 * one offered. A browser language counts by its primary subtag, so "ja-JP"
 * is "ja".
 */
export function chooseLanguage<L extends string>(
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

const store = createStore<Language>(LANGUAGES[0]);
/** The visitor's pick on this page, in case the browser can't keep it. */
let pickedHere: Language | null = null;

/** The language the visitor picked last, if there is one. */
function pickedLanguage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be blocked, as in some private windows. A pick then lasts
    // as long as the page.
    return pickedHere;
  }
}

/** Shows pages in `language`. */
function show(language: Language): void {
  // The browser picks glyphs, and a screen reader its voice, by the page's
  // language.
  document.documentElement.lang = language;
  store.set(language);
}

/** Shows pages in the language the visitor picks, and keeps the pick. */
export function pickLanguage(language: Language): void {
  pickedHere = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // As in pickedLanguage.
  }
  show(language);
}

/**
 * Shows the page in the visitor's language, and again whenever that may have
 * changed: when their browser's languages change, when they pick in another
 * tab, and when the Back button brings back a page that the browser kept as
 * it was.
 */
export function followLanguage(): void {
  const update = () =>
    show(chooseLanguage(LANGUAGES, pickedLanguage(), navigator.languages));
  update();
  window.addEventListener("languagechange", update);
  window.addEventListener("storage", update);
  window.addEventListener("pageshow", update);
}

/** The language pages show. Re-renders when that changes. */
export function useLanguage(): Language {
  return useSyncExternalStore(store.subscribe, store.get);
}

/** The pages' texts in the language they show. */
export function useText(): Dictionary {
  return TEXTS[useLanguage()].pages;
}

/**
 * The props that give a genre's player its texts, in the language pages show.
 */
export function usePlayerText<G extends Exclude<keyof Texts, "pages">>(
  genre: G,
): Texts[G] {
  return TEXTS[useLanguage()][genre];
}
