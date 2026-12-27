import type { Texts } from "../messages/types";
interface CommonControlsProps {
    canUndo: boolean;
    onUndo: () => void;
    canRedo: boolean;
    onRedo: () => void;
    canReset: boolean;
    onReset: () => void;
    onCheck: () => void;
    onHint: () => void;
    /** Whether to show Check. */
    allowCheck: boolean;
    /** Whether to show Hint. */
    allowHint: boolean;
    /** Whether Check and Hint have nothing left to say. */
    completed: boolean;
    /** Presses of Check in this play. */
    checksUsed: number;
    /** Presses of Hint in this play, whether or not a hint came back. */
    hintsUsed: number;
    /** Whether a hint was asked for and is not there yet. */
    hintPending: boolean;
    texts: Texts;
}
/**
 * The way on from a solved puzzle, as large as the buttons of the bar. While the
 * next puzzle is in the making it says so and takes no press.
 */
export declare function NextPuzzleButton({ onClick, pending, texts, }: {
    onClick: () => void;
    pending: boolean;
    texts: Texts;
}): import("react").JSX.Element;
/**
 * The controls every puzzle has, whatever its rules, in one bar right under the
 * board, or at the top of the column beside it: Undo, Redo and Reset on the left,
 * which only change the board, and Check and Hint on the right, which tell the
 * player something about the solution. A host may count those against a play
 * (`onAction` reports each check, `onHintRequest` each hint), so they look
 * different from the rest and show how many times they were used. A host can
 * leave out Hint, or both (`assist` on `<Player>`).
 *
 * Nothing here knows the rules of the puzzle. The tools that belong to it are
 * those of `ZebraLoopTools`.
 */
export declare function CommonControls({ canUndo, onUndo, canRedo, onRedo, canReset, onReset, onCheck, onHint, allowCheck, allowHint, completed, checksUsed, hintsUsed, hintPending, texts, }: CommonControlsProps): import("react").JSX.Element;
export {};
