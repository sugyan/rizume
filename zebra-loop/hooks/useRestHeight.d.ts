import { type RefObject } from "react";
/**
 * Keeps two CSS variables of a layout at the heights that the style sheet needs
 * to fit the whole into the window. `--zebra-rest-height` is what stands above
 * and under the board in a single column, and limits the board: without the
 * footer, which may be below the window, and with the notes as high as they are
 * while no hint covers them, but no higher than the room that they keep. So
 * neither a hint nor an answer that is longer than that has a part in the size
 * of the board.
 * `--zebra-fixed-height` is what a hint in the column beside the board leaves
 * to the rest of that column, and limits the hint.
 */
export declare function useRestHeight(layoutRef: RefObject<HTMLElement | null>): void;
