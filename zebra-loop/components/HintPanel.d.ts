import type { Hint } from "../engine/hint";
import type { Texts } from "../messages/types";
/**
 * For how long the button of the panel takes no press after it has turned into
 * another one, in ms: a second click or tap that comes sooner was meant for the
 * button that stood there before.
 */
export declare const HINT_SETTLE_MS = 400;
interface HintPanelProps {
    hint: Hint;
    /** Whether the hint is told whole, and not only its place. */
    whole: boolean;
    /** What the hint is called, and what it says at this stage. */
    name: string;
    text: string;
    onShowWhole: () => void;
    /** Sets the marks of the hint. */
    onApply: () => void;
    /** Takes the marks off that the hint has found wrong. */
    onErase: () => void;
    onClose: () => void;
    /**
     * Opens the lesson of the technique that the hint is named after. Without it
     * the name is plain text.
     */
    onAbout?: () => void;
    /** Called when the panel goes away with the focus in it. */
    onFocusLost: () => void;
    texts: Texts;
}
/**
 * A hint in words, where the lines for a beginner stand otherwise. A step is
 * told in two stages, so that a player who only wants to know where to look can
 * close it before it gives anything away.
 *
 * The buttons are beside the name, above the text: they stay where they are
 * when the text gets longer, and are there when it has to scroll. "Apply" comes
 * up where "Show why" was, so for a moment it takes no press: nobody sets the
 * marks of a hint by a double click, a row of quick taps or a key that is held
 * down, before the reason is on the screen. How a browser counts clicks has no
 * part in that.
 *
 * Escape closes it and gives the focus back to what had it before the panel. An
 * Escape outside the panel is for the player.
 */
export declare function HintPanel({ hint, whole, name, text, onShowWhole, onApply, onErase, onClose, onAbout, onFocusLost, texts, }: HintPanelProps): import("react").JSX.Element;
export {};
