import type { MouseEvent } from "react";

/** Closes the dialog that a button is in. */
export function closeDialog(event: MouseEvent, answer?: string) {
  event.currentTarget.closest("dialog")?.close(answer);
}
