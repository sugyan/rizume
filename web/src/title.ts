/**
 * The title of the page called `name`, which ends with the site's name. The
 * top page, null, is the site itself.
 */
export function pageTitle(name: string | null): string {
  return name === null ? "Rizume" : `${name} – Rizume`;
}
