import type { CSSProperties } from "react";
/** Joins the class names that are set. */
export declare function classNames(...names: (string | false | null | undefined)[]): string;
/** An inline style that sets CSS custom properties. */
export declare function customProperties(values: Record<`--guchopa-${string}`, number>): CSSProperties;
