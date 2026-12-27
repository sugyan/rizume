import type { CSSProperties } from "react";

/** Joins the class names that are set. */
export function classNames(
  ...names: (string | false | null | undefined)[]
): string {
  return names.filter(Boolean).join(" ");
}

/** An inline style that sets CSS custom properties. */
export function customProperties(
  values: Record<`--guchopa-${string}`, number>,
): CSSProperties {
  return values;
}
