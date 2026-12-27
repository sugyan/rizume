interface CommonControlsProps {
    canUndo: boolean;
    onUndo: () => void;
    canRedo: boolean;
    onRedo: () => void;
    onReset: () => void;
    onCheck: () => void;
    onHint: () => void;
    /**
     * The engine is working on a hint for the board on screen. Hint looks busy
     * but stays clickable: a click asks again, and the pending answer is
     * dropped.
     */
    hintPending: boolean;
    /** Whether to show Check. */
    allowCheck: boolean;
    /** Whether to show Hint. */
    allowHint: boolean;
    /** Checks in this play: presses of Check, and the checks Hint runs. */
    checksUsed: number;
    /** Presses of Hint in this play, whether or not a hint came back. */
    hintsUsed: number;
}
/**
 * The controls every puzzle has, whatever its rules, in one bar below the
 * puzzle's own input: Undo, Redo and Reset on the left, which only change the
 * board, and Check and Hint on the right, which tell the player something about
 * the solution. A host may count those against a play (`onAction` reports each
 * check, `onHintRequest` each hint), so they look different from the rest and
 * show how many times they were used. A host can leave out Hint, or both
 * (`assist` on `<Player>`).
 *
 * Nothing here knows Skyscrapers. The tools that belong to its number entry,
 * Fill memo and Highlight, sit with the number pad instead (see
 * `SkyscrapersTools`), so another puzzle could keep this bar as it is and
 * bring its own tools.
 */
export declare function CommonControls({ canUndo, onUndo, canRedo, onRedo, onReset, onCheck, onHint, hintPending, allowCheck, allowHint, checksUsed, hintsUsed, }: CommonControlsProps): import("react").JSX.Element;
export {};
