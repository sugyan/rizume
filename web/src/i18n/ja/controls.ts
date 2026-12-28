import type { ControlsMessages } from "../../../players/shared/messages";

/** The controls that every player has, and what stands right under them. */
export const controls: ControlsMessages = {
  controlsLabel: "操作",
  undo: "元に戻す",
  reset: "リセット",
  check: "チェック",
  hint: "ヒント",
  used: (times) => `${times}回使いました`,
  checkNone: "いまのところ、間違いはありません。",
  checkSome: (mistakes) => `間違いが${mistakes}か所あります。`,
  solved: "クリア！",
  nextPuzzle: "次の問題",
  hintNext: "次へ",
  hintApply: "反映",
  hintBack: "前へ戻る",
  hintClose: "ヒントを閉じる",
  hintPart: (part, parts) => `ステップ${part}/${parts}`,
  sentenceGap: "",
};
