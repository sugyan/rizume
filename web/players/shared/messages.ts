/** The texts of `Controls`, which every player has among its messages. */
export interface ControlsMessages {
  /** What a screen reader calls the group of the buttons. */
  controlsLabel: string;
  undo: string;
  redo: string;
  reset: string;
  check: string;
  hint: string;
  /** How many times Check or Hint was used in this play, for a screen reader. */
  used: (times: number) => string;
}

/** These texts in English. */
export const controlsMessages: ControlsMessages = {
  controlsLabel: "Game controls",
  undo: "Undo",
  redo: "Redo",
  reset: "Reset",
  check: "Check",
  hint: "Hint",
  used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`,
};
