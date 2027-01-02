import { type RefObject } from "react";
/**
 * Keeps the CSS variable `--zebra-rest-height` of a layout at what stands above and
 * under the board in a single column, which limits the board so that the whole fits
 * into the window. The footer has no part in it, since it may be below the window,
 * and neither has a hint, nor what an answer takes beyond the room that the notes
 * keep: the board stays as it is when these come and go.
 */
export declare function useRestHeight(layoutRef: RefObject<HTMLElement | null>): void;
