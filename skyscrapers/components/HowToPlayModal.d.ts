import { type Messages } from "../messages/default-messages";
export interface HowToPlayModalProps {
    onClose: () => void;
    /** The texts, `rules` above all. English by default. */
    messages?: Messages;
}
export declare function HowToPlayModal({ onClose, messages: t, }: HowToPlayModalProps): import("react").JSX.Element;
