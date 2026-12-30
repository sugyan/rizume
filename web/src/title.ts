/**
 * What the site is, in a few words. It is in English in every language, as the
 * site's name is (docs/design.md, 3.5).
 */
export const TAGLINE = "Daily puzzles, solved by pure logic.";

/**
 * The title of the page called `name`, which ends with the site's name. The
 * top page, null, is the site itself.
 */
export function pageTitle(name: string | null): string {
  return name === null ? "Rizume" : `${name} – Rizume`;
}
