import { type ReactNode, type RefObject } from "react";
import type { DialogMessages } from "./messages";
interface ConfirmDialogProps {
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
}
/**
 * Asks before something is thrown away. The focus starts on Cancel, so that a
 * key pressed in haste throws nothing away.
 */
export declare function ConfirmDialog({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel, }: ConfirmDialogProps): import("react").JSX.Element;
interface HelpDialogProps {
    messages: DialogMessages;
    /** What scrolls in the window, for a player that brings a part into view. */
    contentRef?: RefObject<HTMLDivElement | null>;
    onClose: () => void;
    children: ReactNode;
}
/**
 * The window that explains a puzzle. Its title and the × stay in view over the
 * text, which scrolls and ends with a button that closes the window as well.
 */
export declare function HelpDialog({ messages, contentRef, onClose, children, }: HelpDialogProps): import("react").JSX.Element;
export {};
