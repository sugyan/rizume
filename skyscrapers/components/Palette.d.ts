import type { GameState } from "../state/types";
interface PaletteProps {
    /** The game, whose selected cell the buttons are about. */
    state: GameState;
    /** The number that the board highlights. */
    highlight: number | null;
    onHighlight: (value: number) => void;
    /** These three are called as well when the press can do nothing (`entryRefusal`). */
    onNumber: (value: number) => void;
    onNote: (value: number) => void;
    onErase: () => void;
    onAutoCandidatesChange: (on: boolean) => void;
}
/**
 * The buttons under the board, in three rows with a column for each number. The first
 * row highlights a number on the board, and shows how many of it are left. The second
 * one puts a number into the selected cell or takes it out again, and the third one does
 * that with the notes of the cell. So a button always does the same, and there is
 * nothing to switch before a press.
 *
 * In the last column the button that erases stands beside the numbers, and the switch of
 * the automatic candidates beside the notes. Only the switch is a stop for Tab, since no
 * key does the same.
 */
export declare function Palette({ state, highlight, onHighlight, onNumber, onNote, onErase, onAutoCandidatesChange, }: PaletteProps): import("react").JSX.Element;
export {};
