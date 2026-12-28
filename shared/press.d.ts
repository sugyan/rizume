import type { KeyboardEvent, MouseEvent } from "react";
/**
 * Whether it is the second click of a double click. A third click in a row is a
 * press again: whoever goes on clicking means it, and a button that took none of
 * these clicks would seem dead.
 */
export declare function isDoubleClick({ detail }: MouseEvent): boolean;
/**
 * Keeps a key that is held down from pressing a button again and again, or the
 * title of a part that is folded, as Enter does in a browser. Space presses it
 * once, when it is let go.
 */
export declare function ignoreHeldKey(event: KeyboardEvent): void;
