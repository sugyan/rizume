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
export {};
