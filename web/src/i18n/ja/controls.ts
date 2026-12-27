import type { ControlsMessages } from "../../../players/shared/messages";

/** The controls that every player has. */
export const controls: ControlsMessages = {
  controlsLabel: "操作",
  undo: "元に戻す",
  redo: "やり直す",
  reset: "リセット",
  check: "チェック",
  hint: "ヒント",
  used: (times) => `${times}回使いました`,
};
