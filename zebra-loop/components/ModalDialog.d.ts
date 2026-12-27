import { type ReactNode, type RefObject } from "react";
interface ModalDialogProps {
    /** The id of the heading that names the dialog. */
    labelledBy: string;
    /** What has the focus when the dialog opens. */
    initialFocus: RefObject<HTMLElement | null>;
    /** The classes that set how wide the dialog gets. */
    className: string;
    /**
     * Called once the player has closed the dialog, with the answer that was
     * given to `closeDialog`. The answer is empty if there was none, as after
     * Escape or a click beside the dialog.
     */
    onClose: (answer: string) => void;
    children: ReactNode;
}
/**
 * A window over the page, open for as long as it is rendered. It is a native
 * modal `<dialog>`: the browser keeps the focus and the pointer inside, closes
 * it on Escape and gives the focus back to what had it before. The page behind
 * it does not scroll (see `.zebra-dialog` in `styles.css`).
 */
export declare function ModalDialog({ labelledBy, initialFocus, className, onClose, children, }: ModalDialogProps): import("react").JSX.Element;
export {};
