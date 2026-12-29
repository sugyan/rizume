import type { ControlsMessages } from "./messages";
/** Check or Hint, as a player offers it. */
export interface HelpButton {
    onPress: () => void;
    /** How many times it was used in this play. */
    used: number;
    /** Whether there is nothing for it to say now, as on a solved board. */
    disabled?: boolean;
    /** Whether the answer to the last press is still to come. */
    busy?: boolean;
}
interface ControlsProps {
    messages: ControlsMessages;
    canUndo: boolean;
    onUndo: () => void;
    /** Whether the board has something on it that the player put there. */
    canReset: boolean;
    onReset: () => void;
    /** `false` leaves the button out, as the page may ask for (`assist`). */
    check: HelpButton | false;
    hint: HelpButton | false;
}
/** The height and the shape of these buttons, for one that stands beside them. */
export declare const controlButton = "flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border text-xs whitespace-nowrap cursor-pointer touch-manipulation select-none";
/** What an icon does while its button is at work: nothing if that is quick. */
export declare const busyIcon = "motion-safe:animate-[pulse_1s_0.2s_ease-in-out_infinite] motion-reduce:opacity-40";
/**
 * The controls that every player has, whatever its puzzle, in one bar: Undo and
 * Reset on the left, which only change the board, and Check and Hint on the right,
 * which tell something about the solution. A page may count those against a play
 * (`onAction` reports each check, `onHintRequest` each hint), so they look
 * different from the rest and show how many times they were used. Redo has no
 * button: it is there for the keys alone.
 *
 * All four stand in one line on a phone, down to a window of 320 px. Where the bar
 * has less room than their labels need, as in a narrow column beside a board,
 * Check and Hint go below the others.
 */
export declare function Controls({ messages, canUndo, onUndo, canReset, onReset, check, hint, }: ControlsProps): import("react").JSX.Element;
export {};
