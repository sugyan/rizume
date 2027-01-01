import type { FormMessages } from "../../../players/shared/messages";
import { tiers } from "./tiers";

/** The form for a new puzzle, which every player has. */
export const form: FormMessages = {
  title: "新しい問題",
  recommended: "おすすめ",
  tiers,
  ownChoice: "サイズや難易度を自分で選ぶ",
  size: "サイズ",
  sizeName: (n) => `${n}×${n}`,
  difficulty: "難易度",
  anyDifficulty: "指定なし",
  seed: "シード",
  seedRandom: "ランダム",
  seedHelp:
    "空欄でもかまいません。同じシードと設定からは同じ問題ができますが、サイトの更新で変わることがあります。",
  seedInvalid: "シードは0から18446744073709551615までの整数です。",
  generate: "問題を作る",
  generating: "作成中…",
  preparing: "問題を準備しています…",
  notFound: (difficulty, seed) =>
    seed === null
      ? `「${difficulty}」の問題が見つかりませんでした。もう一度試すか、別の難易度を選んでください。`
      : `シード${seed}では、「${difficulty}」の問題が見つかりませんでした。別のシードか、別の難易度を試してください。`,
  failed:
    "問題を作れませんでした。もう一度試すか、ページを読み込み直してください。",
};
