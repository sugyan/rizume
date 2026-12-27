import {
  handSymbols,
  type AppMessages,
  type Cell,
  type HelpMessages,
  type HintMessages,
  type HintPlacement,
  type Line,
  type Messages,
  type SignRelation,
  type Style,
  type SymbolSet,
} from "../../../players/guchopa";
import type { Translation } from "../translation";
import { difficulties } from "./difficulties";

const NEIGHBOURS: Record<SignRelation["neighbour"], string> = {
  left: "左のマス",
  right: "右のマス",
  above: "上のマス",
  below: "下のマス",
};

/** What a cell is to one of its neighbours, after the name of that neighbour. */
const RELATIONS: Record<SignRelation["relation"], string> = {
  same: "と同じ手",
  differ: "と違う手",
  wins: "に勝つ手",
  loses: "に負ける手",
};

const SIGNS = { same: "「=」", differ: "「×」" } as const;

const SIGN_MEANINGS = { same: "同じ手", differ: "違う手" } as const;

/** "3つ". The counter つ ends at nine: from ten on it is "10個". */
function things(count: number): string {
  return count >= 1 && count <= 9 ? `${count}つ` : `${count}個`;
}

/** "AとB" or "A・B・C". */
function listed(items: readonly string[]): string {
  return items.join(items.length === 2 ? "と" : "・");
}

/** The same for longer items, which can have a ・ in them already: "AとB" or "A、B、C". */
function listedApart(items: readonly string[]): string {
  return items.join(items.length === 2 ? "と" : "、");
}

function lineNoun(line: Line): string {
  return "row" in line ? "行" : "列";
}

function lineName(line: Line): string {
  return "row" in line ? `${line.row + 1}行目` : `${line.col + 1}列目`;
}

/** A cell by its row and column alone: "2行3列". */
function place({ row, col }: Cell): string {
  return `${row + 1}行${col + 1}列`;
}

function cellName(cell: Cell): string {
  return `${place(cell)}のマス`;
}

/** Where cells stand in a line, counted from 1. */
function numbersIn(line: Line, cells: readonly Cell[]): number[] {
  return cells.map(({ row, col }) => ("row" in line ? col : row) + 1);
}

/** Cells of a line by what tells them apart: "4列目", "4・5列目" or "1・2・6行目". */
function placesIn(line: Line, cells: readonly Cell[]): string {
  return `${numbersIn(line, cells).join("・")}${"row" in line ? "列目" : "行目"}`;
}

/** Neighbouring cells of a line from the first to the last: "3〜5列目". */
function spanIn(line: Line, cells: readonly Cell[]): string {
  const numbers = numbersIn(line, cells);
  return `${numbers[0] ?? 0}〜${numbers.at(-1) ?? 0}${"row" in line ? "列目" : "行目"}`;
}

/** Neighbouring cells of a line: "2行目", "2・3行目" or "2〜5行目". */
function groupPlaces(line: Line, cells: readonly Cell[]): string {
  return cells.length < 3 ? placesIn(line, cells) : spanIn(line, cells);
}

/** "4列目のマス" or "4・5列目のマス". */
function cellsIn(line: Line, cells: readonly Cell[]): string {
  return `${placesIn(line, cells)}のマス`;
}

/** How many of each hand a line needs: "グー1つとパー2つ". */
function neededHands(
  needs: readonly { hand: string; count: number }[],
): string {
  return listedApart(needs.map(({ hand, count }) => `${hand}${things(count)}`));
}

/** The hands that cells of a line take: "4列目のマスはパー、6列目のマスはグー". */
function taken(line: Line, placements: readonly HintPlacement[]): string {
  return placements
    .map(({ hand, cells }) => `${cellsIn(line, cells)}は${hand}`)
    .join("、");
}

const hints: Translation<HintMessages> = {
  panel: "ヒント",
  back: "戻る",
  next: "次へ",
  apply: "反映",
  close: "閉じる",
  progress: (current, total) => `ステップ${current}/${total}`,
  technique: {
    pair: {
      name: "2つ並び",
      description: "同じ手が2つ並んだら、そのとなりに3つ目は入りません。",
    },
    sandwich: {
      name: "はさまれたマス",
      description: "同じ手にはさまれた空きマスに、その手は入りません。",
    },
    sign: {
      name: "記号",
      description: "記号の片側に手が入ると、もう片側の手も決まります。",
    },
    "quota-full": {
      name: "片方の手がいっぱい",
      description:
        "片方の手が決まった数だけ入った行や列では、残りのマスはすべてもう片方の手です。",
    },
    "equal-pair-capped": {
      name: "「=」のとなりの手",
      description:
        "「=」でつながった空きマス2つのとなりに手があったら、その手は2マスのどちらにも入りません。",
    },
    "equal-pair-quota": {
      name: "「=」に入りきらない手",
      description:
        "「=」でつながった空きマス2つには、同じ手が2つ入ります。あと1つしか入らない手は、そこには入りません。",
    },
    "cross-pair-count": {
      name: "「×」の数え上げ",
      description:
        "「×」でつながった空きマス2つには、2種類の手が1つずつ入ります。",
    },
    "last-one": {
      name: "あと1つ",
      description:
        "ある手があと1つだけ入る行や列では、その手を空きマスに1つずつ当てはめてみます。",
    },
    "last-pair": {
      name: "あと2つ",
      description:
        "ある手があと2つだけ入る行や列では、その2つを「=」でつながった空きマスに入れてみます。",
    },
    "group-count": {
      name: "組の数え上げ",
      description:
        "空きマスの組の中には、ある手が少なくとも1つ入るものがあります。そういう組だけで残りの数を使い切るなら、ほかのマスにその手は入りません。",
    },
    "balanced-block": {
      name: "2つずつの4マス",
      description:
        "「=」でつながった空きマス2つの両どなりも空いているとき、その4マスには2種類の手が2つずつ入ります。",
    },
    "line-enumeration": {
      name: "埋め方の書き出し",
      description:
        "行や列の埋め方が数通りしかないときは、すべて書き出して、どれにも共通するところを探します。",
    },
    "what-if-short": {
      name: "仮定",
      description: "マスに手を仮に入れて、そこから決まることをたどります。",
    },
    "what-if-long": {
      name: "仮定（深読み）",
      description:
        "マスに手を仮に入れて、そこから決まることを1つずつ、先までたどります。",
    },
  },
  lookAtLine: (line) => `${lineName(line)}を見てください。`,
  lookAtCell: (cell) => `${cellName(cell)}を見てください。`,
  conclusion: ({ line, placements }) =>
    `だから、${taken(line, placements)}に決まります。`,

  pair: ({ line, cells, hand }) =>
    `${lineName(line)}では、${cellsIn(line, cells)}がどちらも${hand}です。` +
    `そのとなりにも${hand}を入れると、3つ続いてしまいます。`,
  sandwich: ({ line, middle, hand }) =>
    `${lineName(line)}では、${placesIn(line, [middle])}の空きマスが2つの${hand}にはさまれています。` +
    `ここにも${hand}を入れると、3つ続いてしまいます。`,
  sign: ({ line, sign, cells, from, hand }) =>
    `${lineName(line)}では、${cellsIn(line, cells)}が${SIGNS[sign]}でつながっているので、` +
    `${SIGN_MEANINGS[sign]}が入ります。${cellsIn(line, [from])}は${hand}です。`,
  quotaFull: ({ line, hand, count }) =>
    `${lineName(line)}には、すでに${hand}が${things(count)}あります。` +
    `1つの${lineNoun(line)}に入るのは${things(count)}までです。`,
  equalPairCapped: ({ line, pair, cap, hand }) =>
    `${lineName(line)}では、${placesIn(line, pair)}の空きマスが「=」でつながっているので、` +
    `同じ手が入ります。すぐとなりの${cellsIn(line, [cap])}が${hand}なので、` +
    `どちらにも${hand}を入れると3つ続いてしまいます。`,
  equalPairQuota: ({ line, pair, hand, count, quota }) =>
    `${lineName(line)}では、${placesIn(line, pair)}の空きマスが「=」でつながっているので、` +
    `同じ手が入ります。この${lineNoun(line)}に入る${hand}は${things(quota)}までで、` +
    `すでに${things(count)}あるので、あと2つは入りません。`,
  pairRest: ({ line, cell, hand }) =>
    `${cellsIn(line, [cell])}も${hand}になりますが、この先では使いません。`,
  crossPairs: ({ line, pairs, hand }) => {
    const places = listedApart(pairs.map((pair) => placesIn(line, pair)));
    return pairs.length === 1
      ? `${lineName(line)}では、${places}の空きマスが「×」でつながっているので、` +
          `どちらか片方だけが${hand}です。`
      : `${lineName(line)}では、${places}の空きマスが、それぞれ「×」でつながっています。` +
          `どの組にも、${hand}はちょうど1つ入ります。`;
  },
  blocks: ({ line, blocks: groups, hand }) => {
    const spans = listedApart(groups.map((cells) => spanIn(line, cells)));
    return groups.length === 1
      ? `${lineName(line)}では、${spans}の4マスが空いていて、` +
          `真ん中の2マスが「=」でつながっています。この2マスがどちらの手でも、` +
          `その両どなりはもう片方の手になるので、4マスに${hand}はちょうど2つ入ります。`
      : `${lineName(line)}では、${spans}がそれぞれ空いていて、` +
          `どの組も真ん中の2マスが「=」でつながっています。この2マスがどちらの手でも、` +
          `その両どなりはもう片方の手になるので、どの組にも${hand}はちょうど2つ入ります。`;
  },
  usedUp: ({ line, hand, count, quota }) => {
    const placed =
      count === 0 ? "これで" : `すでにある${hand}${things(count)}と合わせると`;
    return `${placed}${things(quota)}になり、この${lineNoun(line)}に入る数をすべて使い切ります。`;
  },
  lastOne: ({ line, hand, other }) =>
    `${lineName(line)}に入る${hand}は、あと1つだけです。ほかの空きマスは${other}になります。`,
  blockedByTriple: ({ line, cell, cells, triple }) =>
    `${placesIn(line, [cell])}には入りません。${spanIn(line, cells)}に${triple}が3つ続いてしまいます。`,
  blockedBySign: ({ line, cell, sign, pair }) =>
    `${placesIn(line, [cell])}には入りません。${placesIn(line, pair)}の間の${SIGNS[sign]}に合わなくなります。`,
  lastOneNowhere: ({ line, hand }) =>
    `これで最後の${hand}を入れるマスがなくなり、この${lineNoun(line)}は埋められません。`,
  lastPair: ({ line, pair, hand, count, quota }) =>
    `${lineName(line)}に入る${hand}は${things(quota)}で、` +
    `${count === 0 ? "まだ1つもありません" : `すでに${things(count)}あります`}。` +
    `残りはちょうど2つです。${placesIn(line, pair)}の空きマスは「=」でつながっているので、` +
    `同じ手が入ります。`,
  lastPairTrial: ({ line, hand, other, rest, flaw }) => {
    const broken =
      flaw.kind === "triple"
        ? `${spanIn(line, flaw.cells)}に${flaw.hand}が3つ続いてしまいます`
        : `${SIGNS[flaw.sign]}でつながった${placesIn(line, flaw.pair)}が` +
          `${flaw.sign === "same" ? "違う手" : "同じ手"}になってしまいます`;
    if (rest === 0) return `どちらも${hand}だとすると、${broken}。`;
    return (
      `どちらも${hand}だとすると、この${lineNoun(line)}の${hand}はそれで全部です。` +
      `残りの空きマスは${rest === 1 ? "" : "すべて"}${other}になり、${broken}。`
    );
  },
  lastPairRefuted: ({ hand }) =>
    `この2マスには同じ手が入りますが、それは${hand}ではありません。`,
  cappedPairs: ({ line, pairs, hand, other }) => {
    const [only] = pairs;
    if (pairs.length === 1 && only !== undefined) {
      return (
        `${lineName(line)}では、${placesIn(line, only.cells)}の空きマスが、` +
        `${other}の入った${cellsIn(line, [only.cap])}のとなりにあります。` +
        `どちらにも${other}を入れると3つ続いてしまうので、少なくとも片方は${hand}です。`
      );
    }
    const places = pairs.map(
      ({ cells, cap }) =>
        `${placesIn(line, cells)}（${placesIn(line, [cap])}のとなり）`,
    );
    return (
      `${lineName(line)}では、次の空きマスの組が、どれも${other}のとなりにあります：` +
      `${places.join("、")}。組のどちらにも${other}を入れると3つ続いてしまうので、` +
      `どの組にも${hand}が少なくとも1つ入ります。`
    );
  },
  emptyTriples: ({ line, triples, hand, other }) => {
    const spans = listedApart(triples.map((cells) => spanIn(line, cells)));
    return triples.length === 1
      ? `${lineName(line)}では、${spans}の3マスが空いています。` +
          `3つとも${other}にすると続いてしまうので、少なくとも1つは${hand}です。`
      : `${lineName(line)}では、${spans}に、それぞれ空きマスが3つ続いています。` +
          `3つとも${other}にすると続いてしまうので、どの組にも${hand}が少なくとも1つ入ります。`;
  },
  groupCount: ({ line, hand, count, quota, groups }) => {
    const noun = lineNoun(line);
    const placed =
      count === 0
        ? `${lineName(line)}には、まだ${hand}がありません。`
        : `${lineName(line)}には、すでに${hand}が${things(count)}あります。`;
    const places = groups.map((cells) => groupPlaces(line, cells));
    const [needed, exact] =
      groups.length === 1
        ? [
            `${places.join("")}の空きマスに${count === 0 ? "" : "も"}少なくとも1つ入ります。`,
            `そのマスに入る${hand}はちょうど1つで`,
          ]
        : [
            `次の組に${count === 0 ? "" : "も"}、それぞれ少なくとも1つ入ります：${places.join("、")}。`,
            `どの組にも${hand}はちょうど1つ入り`,
          ];
    return (
      `${placed}${needed}${count === 0 ? "これだけで" : "合わせると"}${things(quota)}になり、` +
      `この${noun}に入る数をすべて使い切ります。` +
      `つまり、${exact}、この${noun}のほかのマスに${hand}は入りません。`
    );
  },
  lineEnumeration: ({ line, total, needs, signs }) => {
    const joined = signs.map(
      ({ sign, pair }) => `${placesIn(line, pair)}の間の${SIGNS[sign]}`,
    );
    const limits = joined.length === 0 ? "" : `${listedApart(joined)}に合い、`;
    return (
      `${lineName(line)}に入るのは、あと${neededHands(needs)}です。` +
      `${limits}同じ手が3つ続かない埋め方は、${total}通りしかありません。` +
      (total === 1 ? "" : "印のついたマスの手は、どの埋め方でも変わりません。")
    );
  },
  completion: (hands) => hands.join("・"),

  assumptionTitle: "もし…",
  implicationTitle: (current, total) => `すると…（${current}/${total}）`,
  sameBoard: ({ line, cells }) =>
    `${cellsIn(line, cells)}は、いったん空きに戻してあります。` +
    `ここで使うのは、そのマスが埋まる前の盤面だからです。`,
  sameCell: ({ line, cells }) =>
    `${cellsIn(line, cells)}は、ここではまだ空いているものとして考えます。` +
    `ここで使うのは、そのマスが埋まる前の盤面だからです。`,
  contradictionTitle: "矛盾",
  conclusionTitle: "結論",
  assume: ({ cell, hand }) =>
    `${cellName(cell)}が${hand}だと仮定して、そこから決まることをたどります。`,
  conflict: ({ cell, hands: pair }) =>
    `すると、${cellName(cell)}は、${listed(pair)}の両方でなければならなくなります。`,
  brokenTriple: ({ line, cells, hand }) =>
    `すると、${lineName(line)}の${spanIn(line, cells)}に、${hand}が3つ続いてしまいます。`,
  brokenQuota: ({ line, hand, count, quota }) =>
    `すると、${lineName(line)}の${hand}が${things(count)}になってしまいます。` +
    `入るのは${things(quota)}までです。`,
  brokenSign: ({ line, sign, pair }) =>
    `すると、${lineName(line)}の${SIGNS[sign]}でつながった${placesIn(line, pair)}が、` +
    `${sign === "same" ? "違う手" : "同じ手"}になってしまいます。`,
  refuted: ({ cell, assumed, hand }) =>
    `だから、${cellName(cell)}は${assumed}ではなく、${hand}です。`,

  searching: "ヒントを探しています…",
  mistakes: (count) =>
    `間違っている手が${count}か所あります。直すとヒントが出ます。`,
  stuckTitle: "ヒントはありません",
  stuck:
    "この盤面では、どの手筋を使っても次の一手が見つかりません。代わりに、印のついたマスの答えを見ることができます。",
  reveal: "答えを見る",
  revealed: ({ cell, hand }) => `${cellName(cell)}の答えは${hand}です。`,
  failed:
    "ヒントを出せませんでした。このまま続けて、あとでもう一度試してください。",
  unsupported: "この問題ではヒントを使えません。",
};

/** The letters that place the hands, in the order of the hands. */
const HAND_KEYS = ["R", "P", "S"] as const;

const help: Translation<HelpMessages> = {
  title: "遊び方",
  close: "わかりました",
  goal: (hands) =>
    `すべてのマスを${hands.join("か")}で埋めます。どの問題にも解答は1つだけで、理詰めで解けます。`,
  rulesTitle: "ルール",
  noThree: "行でも列でも、同じ手が3つ以上続くことはありません。",
  noThreeExample: ({ fine, broken, hand }) =>
    `${lineName(fine)}はルールどおりです。${lineName(broken)}は${hand}が3つ続いています。`,
  balance: (hands) => `どの行と列にも、${listed(hands)}が同じ数ずつ入ります。`,
  balanceExample: ({ fine, line, hand, count, quota }) =>
    `${lineName(fine)}はルールどおりです。${lineName(line)}には${hand}が${things(count)}ありますが、` +
    `入るのは${things(quota)}までです。`,
  signs: "「=」の両どなりには同じ手が、「×」の両どなりには違う手が入ります。",
  signsExample:
    "「=」の両どなりはどれも同じ手、「×」の両どなりはどれも違う手です。",
  playTitle: "操作",
  tap: (hands) =>
    `マスをタップ（クリック）するたびに、${hands.join("、")}、空きの順に変わります。`,
  givens: "はじめから入っている手は変えられません。",
  keyboard: (hands) => {
    const keys = hands.map(
      (hand, index) => `${index + 1}か${HAND_KEYS[index] ?? ""}で${hand}`,
    );
    return (
      `キーボードでは、矢印キーでマスを移動します。${keys.join("、")}が入り、` +
      `0かBackspaceで消えます。Ctrl+Zで元に戻します。`
    );
  },
  assistTitle: "行き詰まったら",
  liveFeedback: "ルールに合わない手には、その場で印がつきます。",
  check: "「チェック」は、解答と違う手に印をつけます。",
  hint:
    "「ヒント」は、次の一手を説明します。はじめに見る場所、続いて理由を示します。" +
    "そのまま盤面に反映することも、ヒントを閉じて自分で入れることもできます。",
};

const STYLES: Record<Style, string> = {
  mixed: "手と記号",
  "sign-heavy": "記号多め",
  classic: "手だけ",
};

/** Stands for the difficulty of a puzzle that was asked for without one. */
const NO_DIFFICULTY = "難易度の指定なし";

function sizeName(size: number): string {
  return `${size}×${size}`;
}

const app: Translation<AppMessages> = {
  label: "問題",
  shownLabel: ({ size, style, difficulty, seed }) =>
    `問題：${sizeName(size)}、${STYLES[style]}、${difficulty ?? NO_DIFFICULTY}、シード${seed}`,
  formTitle: "新しい問題",
  size: "サイズ",
  sizeName,
  style: "手がかり",
  styleName: STYLES,
  difficulty: "難易度",
  anyDifficulty: "指定なし",
  seed: "シード",
  seedPlaceholder: "ランダム",
  seedHelp:
    "空欄でもかまいません。同じシードと設定からは、いつも同じ問題ができます。",
  seedInvalid: "シードは0から18446744073709551615までの整数です。",
  generate: "問題を作る",
  generating: "作成中…",
  loading: "読み込み中…",
  preparing: "問題を準備しています…",
  infoFailed: "問題を作るプログラムを起動できませんでした。",
  slow: "いつもより時間がかかっています。",
  retry: "もう一度試す",
  nothingOffered: "いま作れる問題はありません。",
  targetNotReached: ({ difficulty, seed, fixed }) =>
    fixed
      ? `シード${seed}では、「${difficulty}」の問題が見つかりませんでした。` +
        `別のシードか、別の難易度を試してください。`
      : `このシードでは、「${difficulty}」の問題が見つかりませんでした。` +
        `もう一度「問題を作る」を押すと、別のシードで試します。別の難易度も選べます。`,
  unsupported: "この設定の問題は作れません。ほかの設定を選んでください。",
  invalidRequest: "この設定では問題を作れませんでした。",
  failed: "問題を作れませんでした。もう一度試してください。",
  summaryLabel: "この問題",
  summary: ({ size, style, difficulty }) => [
    sizeName(size),
    STYLES[style],
    difficulty ?? NO_DIFFICULTY,
  ],
  summarySeed: (seed) => `シード：${seed}`,
};

const [rock, paper, scissors] = handSymbols.hands;

/** The hands' names, which the texts below take from the symbols. */
export const guchopaSymbols: SymbolSet = {
  hands: [
    { ...rock, label: "グー" },
    { ...paper, label: "パー" },
    { ...scissors, label: "チョキ" },
  ],
};

/**
 * The texts of guchopa's player in Japanese.
 *
 * - A row is 2行目, a column 3列目 and a cell 2行3列. In a sentence about one
 *   line its cells are 2・5列目 of a row, and neighbours 3〜5列目.
 * - The signs stand in brackets, 「=」 and 「×」, and so do the names of buttons
 *   and the hands that fill several cells, 「グー・パー」.
 * - The hands and signs that a puzzle starts with are its 手がかり, never
 *   ヒント, which is only what the Hint button gives.
 * - もう before a number can mean "one more", so what a line holds already is
 *   すでに.
 *
 * What only the game of three hands says is missing, since the site doesn't
 * offer that game (docs/design.md, 3.3).
 */
export const guchopa: Translation<Messages> = {
  boardLabel: (size) => `盤面（${sizeName(size)}）`,
  cellLabel: (cell) => {
    const parts = [place(cell), cell.hand ?? "空き"];
    if (cell.candidates.length > 0)
      parts.push(`候補は${listed(cell.candidates)}`);
    if (cell.given) parts.push("はじめからある手");
    if (cell.flagged) parts.push("間違い");
    if (cell.conflict) parts.push("ルール違反");
    const signs = cell.signs.map(
      ({ relation, neighbour }) =>
        `${NEIGHBOURS[neighbour]}${RELATIONS[relation]}`,
    );
    return signs.length === 0
      ? parts.join("、")
      : `${parts.join("、")}。${signs.join("、")}`;
  },
  keyboardHelp: (hands) => {
    const keys = hands.map((hand, index) => `${index + 1}で${hand}`).join("、");
    return `矢印キーでマスを移動します。${keys}が入り、0で消えます。`;
  },
  sentenceGap: "",
  difficulty: difficulties,
  difficultyLabel: (name) => `難易度：${name}`,
  newPuzzle: "新しい問題",
  controls: "操作",
  undo: "元に戻す",
  redo: "やり直す",
  reset: "リセット",
  check: "チェック",
  hint: "ヒント",
  resetTitle: "リセットしますか？",
  resetMessage: "入れた手がすべて消えます。元に戻せません。",
  resetConfirm: "リセット",
  leaveTitle: "新しい問題に移りますか？",
  leaveMessage: "この盤面に入れた手は失われます。",
  leaveConfirm: "新しい問題へ",
  cancel: "キャンセル",
  checkResult: (mistakes) =>
    mistakes === 0
      ? "いまのところ、間違いはありません。"
      : `間違っている手が${mistakes}か所あります。`,
  solvedTitle: "クリア！",
  solvedDetail: ({ checks, hints }) => {
    const used = [
      ...(checks > 0 ? [`チェックを${checks}回`] : []),
      ...(hints > 0 ? [`ヒントを${hints}回`] : []),
    ];
    return used.length === 0
      ? "チェックもヒントも使わずに解きました。"
      : `${used.join("、")}使いました。`;
  },
  solvedAnnouncement: "クリアしました。",
  hints,
  help,
  app,
};
