import type { DialogMessages, FrameMessages } from "./messages";
interface HeaderProps {
    messages: FrameMessages & Pick<DialogMessages, "howToPlay">;
    /** The name of the puzzle, as the heading of the page. */
    title?: string | undefined;
    /** The name of the difficulty. */
    difficulty?: string | undefined;
    onShowHowToPlay?: (() => void) | undefined;
    onNewPuzzle?: (() => void) | undefined;
}
/**
 * The line over the board: which puzzle it is and how hard, the rules, and the way
 * to another puzzle.
 *
 * It is one line on a phone too, and in a narrow column beside a board, where the
 * name gets smaller. The buttons are higher than the line, for a finger, and take
 * no more room for it.
 */
export declare function Header({ messages, title, difficulty, onShowHowToPlay, onNewPuzzle, }: HeaderProps): import("react").JSX.Element | null;
interface MadeOfProps {
    messages: FrameMessages;
    /** The names of what was chosen in the form, in its order. */
    choices: readonly string[];
    /** The name of the difficulty that was asked for, or `null` for any. */
    difficulty: string | null;
    seed: string;
}
/**
 * The line under a puzzle of the form: what gives the same puzzle again. On a phone
 * the seed has a line of its own. One tap or click selects it, to copy it.
 */
export declare function MadeOf({ messages, choices, difficulty, seed }: MadeOfProps): import("react").JSX.Element;
export {};
