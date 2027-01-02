import { type ReactNode, type RefObject } from "react";
import type { ControlsMessages } from "./messages";
/**
 * For how long the buttons take no press after the panel has opened, and the one
 * that leads on after it has turned into another one, in ms: a second click or tap
 * that comes sooner was meant for what stood there before.
 */
export declare const HINT_SETTLE_MS = 400;
/** A hint, of which the panel shows one part at a time. */
export interface ShownHint {
    /** The name of the technique, or what this part is about. */
    name: string;
    /** The part on show, counted from 0, and how many there are. */
    part: number;
    parts: number;
    /** What this part says. */
    text: ReactNode;
    /** The button of the last part, which ends the hint. */
    action: {
        label: string;
        onPress: () => void;
    };
    /** Makes the name a button that tells more, by what a screen reader calls it. */
    about?: {
        label: string;
        onPress: () => void;
    } | undefined;
}
interface HintPanelProps {
    messages: ControlsMessages;
    /** `null` while no hint is open. */
    hint: ShownHint | null;
    onPart: (part: number) => void;
    onClose: () => void;
    /** The player, which the panel takes the focus from. */
    player: RefObject<HTMLElement | null>;
}
/**
 * A hint in words, for the place right after the board that it speaks of, which
 * stays in view with it where the window has the room. It comes in parts, so that a
 * player who only wants to know where to look can close it before it gives more
 * away: first the technique and the place, and in the last part what follows and
 * the button that does it on the board.
 *
 * The buttons are beside the name, over the text, and so stay where they are when
 * the text gets longer.
 *
 * It takes the focus when it opens, and gives it back when it closes. Without a hint
 * there is only the live region, in which a screen reader hears the first part, too.
 */
export declare function HintPanel({ messages, hint, onPart, onClose, player, }: HintPanelProps): import("react").JSX.Element;
export {};
