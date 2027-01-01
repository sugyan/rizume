import type { Difficulty } from "./difficulty";
import type { Tier } from "./preset";

/**
 * The texts of `Controls`, of what stands right under it, `CheckResult` and
 * `Solved`, and of `HintPanel`, which every player has among its messages.
 */
export interface ControlsMessages {
  /** What a screen reader calls the group of the buttons. */
  controlsLabel: string;
  undo: string;
  reset: string;
  check: string;
  hint: string;
  /** How many times Check or Hint was used in this play, for a screen reader. */
  used: (times: number) => string;
  /** What Check says while nothing on the board is wrong. */
  checkNone: string;
  /** What it says when so many entries are wrong. The board marks which. */
  checkSome: (mistakes: number) => string;
  /** What stands there once the board is solved. */
  solved: string;
  /** The button beside it. The puzzle that it gives has the same settings. */
  nextPuzzle: string;
  /** The button that goes on to the next part of a hint. */
  hintNext: string;
  /** The one of its last part, which does on the board what the hint says. */
  hintApply: string;
  /** What a screen reader calls the arrow back to the part before. */
  hintBack: string;
  /** What it calls the × over a hint. */
  hintClose: string;
  /** What it says of a part, which has "1/2" over it. */
  hintPart: (part: number, parts: number) => string;
  /** Stands between two sentences that follow each other. */
  sentenceGap: string;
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

/** The texts of the lines over and under a board, which every player has. */
export interface FrameMessages {
  newPuzzle: string;
  /** What a screen reader says of the difficulty, which is over the board as it is. */
  difficultyLabel: (name: string) => string;
  /**
   * What the form asked for, in its order: the names of the choices, with that of
   * the difficulty as the last one, which is `null` if any would do.
   */
  madeOf: (choices: readonly string[], difficulty: string | null) => string;
  /** The seed, as it is, so that one click selects it. */
  seedOf: (seed: string) => string;
}

/** The texts of the form for a new puzzle, which every player has as `form`. */
export interface FormMessages {
  title: string;
  /** The choice between the puzzles that the form recommends, by their tiers. */
  recommended: string;
  tiers: Record<Tier, string>;
  /** The button that opens the choice of everything by itself, and closes it. */
  ownChoice: string;
  size: string;
  sizeName: (n: number) => string;
  difficulty: string;
  /** The choice of a puzzle that may have any. */
  anyDifficulty: string;
  seed: string;
  /** Stands in the field for the seed while it is empty. */
  seedRandom: string;
  /** Stands under the field, and tells what a seed is. */
  seedHelp: string;
  /** The field holds something else. It names the largest seed. */
  seedInvalid: string;
  generate: string;
  /** The same button while the engine works. */
  generating: string;
  /** The puzzle that a link names is on its way. */
  preparing: string;
  /**
   * No puzzle came up that has the difficulty asked for, by its name. The seed is
   * `null` if it was drawn at random.
   */
  notFound: (difficulty: string, seed: string | null) => string;
  /** The engine failed. */
  failed: string;
}

/** The texts of `Controls` in English. */
export const controlsMessages: ControlsMessages = {
  controlsLabel: "Game controls",
  undo: "Undo",
  reset: "Reset",
  check: "Check",
  hint: "Hint",
  used: (times) => `Used ${times} ${times === 1 ? "time" : "times"}`,
  checkNone: "No mistakes so far.",
  checkSome: (mistakes) =>
    mistakes === 1 ? "There is 1 mistake." : `There are ${mistakes} mistakes.`,
  solved: "Solved!",
  nextPuzzle: "Next puzzle",
  hintNext: "Next",
  hintApply: "Apply",
  hintBack: "Back",
  hintClose: "Close the hint",
  hintPart: (part, parts) => `Step ${part} of ${parts}`,
  sentenceGap: " ",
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

/** The texts over and under a board in English. */
export const frameMessages: FrameMessages = {
  newPuzzle: "New puzzle",
  difficultyLabel: (name) => `Difficulty: ${name}`,
  madeOf: (choices, difficulty) =>
    [...choices, difficulty ?? "Any difficulty"].join(" · "),
  seedOf: (seed) => `Seed: ${seed}`,
};

/** The difficulties in English. */
export const difficultyNames: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
  master: "Master",
};

/** The texts of the form in English. */
export const formMessages: FormMessages = {
  title: "New puzzle",
  recommended: "Recommended",
  tiers: {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  },
  ownChoice: "Choose size and difficulty",
  size: "Size",
  sizeName: (n) => `${n}×${n}`,
  difficulty: "Difficulty",
  anyDifficulty: "Any",
  seed: "Seed",
  seedRandom: "random",
  seedHelp:
    "Optional. The same seed and settings give the same puzzle, though an update may change it.",
  seedInvalid: "A seed is a whole number from 0 to 18446744073709551615.",
  generate: "Generate",
  generating: "Generating…",
  preparing: "Preparing the puzzle…",
  notFound: (difficulty, seed) =>
    seed === null
      ? `No ${difficulty.toLowerCase()} puzzle came up. Try again, or choose another difficulty.`
      : `No ${difficulty.toLowerCase()} puzzle came up for seed ${seed}. Try another seed or another difficulty.`,
  failed: "The puzzle could not be generated. Try again, or reload the page.",
};
