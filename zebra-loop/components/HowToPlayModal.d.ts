import type { Technique } from "../engine/hint";
import type { Messages } from "../messages/types";
import type { Assist } from "../types";
export interface HowToPlayModalProps {
    /** The texts, for a host that has its own. By default `defaultMessages`. */
    messages?: Messages;
    /**
     * The technique whose lesson the window opens at, unfolded. By default it opens
     * at its beginning.
     */
    technique?: Technique;
    /**
     * The help that the host allows, as for `<Player>`, `"hint"` by default. What
     * is not there is left out of the window: Check with `"none"`, and Hint and
     * the split of a number unless it is `"hint"`.
     */
    assist?: Assist;
    /** Called once the player has closed the window. */
    onClose: () => void;
}
/**
 * The window that explains the puzzle: its rules, the controls of the player and
 * the techniques. It is open for as long as it is rendered.
 */
export declare function HowToPlayModal({ messages: texts, technique, assist, onClose, }: HowToPlayModalProps): import("react").JSX.Element;
