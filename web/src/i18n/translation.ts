import { isValidElement, type ReactNode } from "react";

/** What a translation has whole or not at all. */
type Text = ReactNode | readonly unknown[] | ((...values: never[]) => unknown);

/**
 * The texts of a dictionary `T` in another language. It may lack any of them,
 * which then show in English.
 */
export type Translation<T> = {
  [Key in keyof T]?: T[Key] extends Text ? T[Key] : Translation<T[Key]>;
};

/** A dictionary, or a part of one, with its texts by key. */
type Part = Record<string, unknown>;

function isPart(value: unknown): value is Part {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !isValidElement(value)
  );
}

function merged(base: Part, translation: Part): Part {
  const texts = { ...base };
  for (const [key, text] of Object.entries(translation)) {
    const part = texts[key];
    if (isPart(part) && isPart(text)) texts[key] = merged(part, text);
    else if (text !== undefined) texts[key] = text;
  }
  return texts;
}

/** The texts of `base`, with those that `translation` has in their place. */
export function translated<T extends object>(
  base: T,
  translation: Translation<T>,
): T {
  return merged(base as Part, translation as Part) as T;
}
