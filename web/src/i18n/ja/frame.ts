import type { FrameMessages } from "../../../players/shared/messages";

/** The lines over and under a board, which every player has. */
export const frame: FrameMessages = {
  newPuzzle: "新しい問題",
  difficultyLabel: (name) => `難易度：${name}`,
  madeOf: (choices, difficulty) =>
    [...choices, difficulty ?? "難易度の指定なし"].join(" · "),
  seedOf: (seed) => `シード：${seed}`,
};
