import type { Hand } from "../engine/types";
import type { Messages } from "../messages";
import { type EntryRefusal } from "../state/reducer";
import type { GameState } from "../state/types";
import type { SymbolSet } from "../symbols/types";
/** The properties of `Palette`. */
export interface PaletteProps {
    /** The game, whose selected cell the buttons are about. */
    state: GameState;
    symbols: SymbolSet;
    messages: Messages;
    /** A hand was pressed that `entryRefusal` has nothing against, for the cell or for its note. */
    onHand: (hand: Hand) => void;
    onNote: (hand: Hand) => void;
    onErase: () => void;
    /** A button was pressed that does nothing at the moment: that of a hand, or for `null` to erase. */
    onRefused: (reason: EntryRefusal, hand: Hand | null) => void;
    onAutoCandidatesChange: (on: boolean) => void;
}
/**
 * The buttons with which the three-hand game is entered, for the selected
 * cell, in two rows. The first one has a button for every hand and one to
 * erase. The second one has the hands again, drawn small, for the note of an
 * empty cell, and the switch that turns automatic candidates on. So a button
 * always does the same, and there is nothing to switch before a press.
 *
 * A button of a hand is pressed in while the cell holds the hand or, for
 * notes, while the cell shows it. A button that would do nothing is disabled
 * and says why, to assistive technology in its description and to everybody
 * when it is pressed.
 */
export declare function Palette({ state, symbols, messages, onHand, onNote, onErase, onRefused, onAutoCandidatesChange, }: PaletteProps): import("react").JSX.Element;
