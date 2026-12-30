import type { ReactNode } from "react";
import type { Hand } from "../engine/types";
/** How one hand looks and what it is called. */
export interface HandSymbol {
    /** The name of the hand in labels and announcements, for example "rock". */
    label: string;
    /**
     * Draws the hand. The drawing fills the square it is put into and takes its
     * colour from `currentColor`; the board sets a colour per hand.
     */
    render: () => ReactNode;
}
/**
 * The symbols of the three hands. Index `hands` with a `Hand`: 0 is rock, 1
 * is paper and 2 is scissors. A set always describes all three, also when a
 * puzzle uses only the first two.
 */
export interface SymbolSet {
    hands: readonly [rock: HandSymbol, paper: HandSymbol, scissors: HandSymbol];
    /**
     * The order in which a player with three hands shows and names them, which
     * is a matter of the language: that of the buttons, the number keys, the
     * places in a note and the lists in texts. Default: rock, paper, scissors.
     * Two hands are always rock and paper.
     */
    order?: readonly [Hand, Hand, Hand] | undefined;
}
