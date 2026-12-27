/** The texts of `Controls`, which every player has among its messages. */
export interface ControlsMessages {
  /** What a screen reader calls the group of the buttons. */
  controlsLabel: string;
  undo: string;
  reset: string;
  check: string;
  hint: string;
  /** How many times Check or Hint was used in this play, for a screen reader. */
  used: (times: number) => string;
}

/**
 * The texts of the dialogs that every player has among its messages. What is
 * lost with a puzzle is up to the player, which adds `resetMessage` and
 * `leaveMessage`.
 */
export interface DialogMessages {
  /** The title of the rules, and the button that opens them. */
  howToPlay: string;
  /** What a screen reader calls the × over them. */
  close: string;
  /** The button at their end, which closes them as well. */
  gotIt: string;
  /** The question before a Reset. `reset` is the button that confirms it. */
  resetTitle: string;
  /** The question before a puzzle is left for a new one, and that button. */
  leaveTitle: string;
  leaveConfirm: string;
  /** The other button of both. */
  cancel: string;
}

/** The texts of `Controls` in English. */
export const controlsMessages: ControlsMessages = {
  controlsLabel: "Game controls",
  undo: "Undo",
  reset: "Reset",
  check: "Check",
  hint: "Hint",
  used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`,
};

/** The texts of the dialogs in English. */
export const dialogMessages: DialogMessages = {
  howToPlay: "How to play",
  close: "Close",
  gotIt: "Got it",
  resetTitle: "Reset the puzzle?",
  leaveTitle: "Leave this puzzle?",
  leaveConfirm: "New puzzle",
  cancel: "Cancel",
};
