import type {
  CluePosition,
  HintAction,
  Line,
  Messages,
} from "../../../players/skyscrapers";
import type { Translation } from "../translation";
import { controls } from "./controls";
import { dialogs } from "./dialogs";
import { difficulties } from "./difficulties";
import { form } from "./form";
import { frame } from "./frame";

/** A cell, by its row and column, counted from 1. */
function cell(row: number, col: number): string {
  return `${row + 1}行${col + 1}列`;
}

function cells(cells: readonly [number, number][], between = "・"): string {
  return cells.map(([row, col]) => cell(row, col)).join(between);
}

function line(line: Line): string {
  return "row" in line ? `${line.row + 1}行目` : `${line.col + 1}列目`;
}

function lines(lines: readonly Line[]): string {
  return lines.map(line).join("・");
}

function clue(clue: CluePosition): string {
  if ("top" in clue) return `${clue.top + 1}列目の上の数字`;
  if ("bottom" in clue) return `${clue.bottom + 1}列目の下の数字`;
  if ("left" in clue) return `${clue.left + 1}行目の左の数字`;
  return `${clue.right + 1}行目の右の数字`;
}

const SIDES = { top: "上", bottom: "下", left: "左", right: "右" };

/** The clues on both sides of a line. */
function bothClues(line: Line): string {
  return "row" in line ? "左と右の数字" : "上と下の数字";
}

/**
 * What a step does to the board. A cell that loses several candidates is named
 * once, since the name of a cell is longer than in English.
 */
function actions(actions: readonly HintAction[]): string {
  const groups: HintAction[][] = [];
  for (const action of actions) {
    const group = groups.at(-1);
    if (
      group?.[0].kind === action.kind &&
      group[0].row === action.row &&
      group[0].col === action.col
    ) {
      group.push(action);
    } else {
      groups.push([action]);
    }
  }
  return groups
    .map((group) => {
      const [{ kind, row, col }] = group;
      const values = group.map(({ value }) => value).join("・");
      return kind === "place"
        ? `${cell(row, col)}に${values}を入れる`
        : `${cell(row, col)}の候補から${values}を消す`;
    })
    .join("、");
}

/**
 * The texts of Skyscrapers' player in Japanese. The numbers outside the grid
 * are 外の数字, never ヒント, which is only what Hint gives.
 */
export const skyscrapers: Translation<Messages> = {
  title: "Skyscrapers",
  difficulties,
  ...frame,
  ...dialogs,
  resetMessage: "入力した数字とメモがすべて消えます。元に戻せません。",
  leaveMessage: "この盤面に入力した数字とメモは失われます。",

  board: {
    label: (n) => `${n}×${n}の盤面`,
    cell: ({ row, col, value, candidates, given, wrong, clues }) => {
      const parts = [cell(row, col), value ?? "空き"];
      if (candidates.length > 0) parts.push(`候補は${candidates.join("・")}`);
      if (given) parts.push("はじめからある数字");
      if (wrong) parts.push("間違い");
      const around = clues.map(
        ({ side, value, broken }) =>
          `${SIDES[side]}${value}${broken ? "（合っていません）" : ""}`,
      );
      return around.length === 0
        ? parts.join("、")
        : `${parts.join("、")}。外の数字は${around.join("、")}`;
    },
  },

  palette: {
    highlights: "ハイライト",
    numbers: "数字",
    notes: "メモ",
    highlight: (value) => `${value}をハイライト`,
    left: (count) => (count === 0 ? "すべて入っています" : `残り${count}つ`),
    note: (value) => `${value}のメモ`,
    erase: "消す",
    autoCandidates: "候補を自動で表示",
    auto: "自動",
    refused: ({ reason, value }) => {
      switch (reason) {
        case "solved":
          return "この問題はもう解けています。";
        case "nothing-selected":
          return "先にマスを選んでください。";
        case "given":
          return "はじめから入っている数字は変えられません。";
        case "filled":
          return "メモを書けるのは空きマスだけです。";
        case "nothing-to-erase":
          return "このマスには消すものがありません。";
        case "ruled-out":
          return `同じ行か列に${value}があるので、ここには入りません。`;
        case "last-candidate":
          return `ここに残っている候補は${value}だけです。`;
      }
    },
  },

  controls,

  hint: {
    techniques: {
      "naked-singles": "候補が1つ",
      "hidden-singles": "入る場所が1つ",
      "clue-pruning": "外の数字による絞り込み",
      "visibility-analysis": "見え方の分析",
      "naked-sets": "予約",
      "x-wing": "X-Wing",
      "xy-chain": "XYチェーン",
      "als-xz": "ALS-XZ",
      "prefix-permutation": "手前までの並び",
      "simple-permutation": "並びが数通り",
      "permutation-enumeration": "並びの書き出し",
      "dual-clue-permutation": "両側からの書き出し",
      "simple-forcing-chain": "仮定",
      "full-forcing-chain": "仮定（深読み）",
    },
    descriptions: {
      "naked-singles": "マスに入る候補が、1つだけ残っています。",
      "hidden-singles":
        "行や列の中で、その数字が入るマスが1つだけ残っています。",
      "clue-pruning":
        "外の数字だけを見て、見えるビルの数が合わなくなる候補を消します。",
      "visibility-analysis":
        "いちばん高いビルより手前のビルがすべて見えるときは、手前から順に高くなっていきます。",
      "naked-sets":
        "行や列のいくつかのマスに、候補がマスの数と同じだけしかないとき、その数字はそれらのマスに入ります。ほかのマスには入りません。",
      "x-wing":
        "いくつかの行で、ある数字の入る場所が、行の数と同じだけの列に限られているとき、その列のほかのマスには入りません。行と列を入れ替えても同じです。",
      "xy-chain":
        "候補が2つのマスを順にたどると、両端のどちらかに必ず同じ数字が入ります。両端のどちらとも同じ行か列にあるマスには、その数字は入りません。",
      "als-xz":
        "候補がマスの数より1つだけ多い組を、2つ使います。つなぎの数字は両方の組には入れないので、もう1つの共通の数字が、必ずどちらかの組に入ります。",
      "prefix-permutation":
        "外の数字の側から見て、このマスまでに見えるビルの数は、ここまでの並びだけで決まります。どう並べても外の数字に合わなくなる候補は消せます。",
      "simple-permutation":
        "外の数字に合う並びが、数通りしかありません。どの並びにも出てこない候補は消せます。",
      "permutation-enumeration":
        "外の数字に合う並びをすべて書き出します。どの並びにも出てこない候補は消せます。",
      "dual-clue-permutation":
        "行や列の両側の数字に合う並びをすべて書き出します。どの並びにも出てこない候補は消せます。",
      "simple-forcing-chain":
        "マスに数字を仮に入れて進めると、すぐに矛盾します。だから、その数字は入りません。",
      "full-forcing-chain":
        "マスに数字を仮に入れて先までたどると、どこかで矛盾します。だから、その数字は入りません。",
    },
    cell,
    actions,
    places: {
      "single-candidate": ({ row, col }) => `${cell(row, col)}を見てください。`,
      "unique-in-line": (reason) => `${line(reason.line)}を見てください。`,
      "set-in-line": (reason) => `${line(reason.line)}を見てください。`,
      "fish-pattern": (reason) =>
        `${lines(reason.base_lines)}で、${reason.value}が入る場所を見てください。`,
      "permutation-elimination": (reason) =>
        `${line(reason.line)}と、${clue(reason.clue)}を見てください。`,
      "dual-clue-permutation-elimination": (reason) =>
        `${line(reason.line)}と、その${bothClues(reason.line)}を見てください。`,
      "xy-chain-elimination": (reason) =>
        `${cells(reason.chain, "→")}と、候補を順にたどってください。`,
      "als-xz-elimination": (reason) =>
        `「${cells(reason.als_a)}」と「${cells(reason.als_b)}」の2組を見てください。`,
      "forcing-chain-elimination": (reason) =>
        `${cell(...reason.assumed_cell)}を見てください。`,
      "initial-clue-constraint": (reason) =>
        `${clue(reason.clue)}を見てください。`,
      "visibility-forcing": (reason) =>
        `${line(reason.line)}と、${clue(reason.clue)}を見てください。`,
    },
    reasons: {
      "single-candidate": ({ row, col }) =>
        `${cell(row, col)}は、候補が1つしか残っていません。`,
      "unique-in-line": (reason) =>
        `${line(reason.line)}で${reason.value}が入るマスは1つだけです。`,
      "set-in-line": (reason) =>
        `${line(reason.line)}の${reason.values.join("・")}は、${cells(reason.cells)}に入ると決まっています。`,
      "fish-pattern": (reason) => {
        const covers = "row" in reason.cover_lines[0] ? "行" : "列";
        return `${lines(reason.base_lines)}で${reason.value}が入る場所は、${lines(reason.cover_lines)}だけです。だから、その${covers}のほかのマスに${reason.value}は入りません。`;
      },
      "permutation-elimination": (reason) =>
        `${clue(reason.clue)}に合う並びを考えると、次の候補はどれにも出てきません。`,
      "dual-clue-permutation-elimination": (reason) =>
        `${line(reason.line)}の${bothClues(reason.line)}の両方に合う並びを考えると、次の候補はどれにも出てきません。`,
      "xy-chain-elimination": (reason) =>
        `${cells(reason.chain, "→")}とたどると、両端のどちらかに必ず${reason.eliminated_value}が入ります。だから、両端のどちらとも同じ行か列にあるマスに${reason.eliminated_value}は入りません。`,
      "als-xz-elimination": (reason) =>
        `「${cells(reason.als_a)}」と「${cells(reason.als_b)}」の2組は、${reason.rcc_value}でつながっています。どちらかの組に必ず${reason.eliminated_value}が入るので、両方の組と同じ行か列にあるマスに${reason.eliminated_value}は入りません。`,
      "forcing-chain-elimination": (reason) =>
        `${cell(...reason.assumed_cell)}を${reason.assumed_value}と仮定すると矛盾するので、${reason.assumed_value}は入りません。`,
      "initial-clue-constraint": (reason) =>
        `${clue(reason.clue)}から、次の候補は最初から消せます。`,
      "visibility-forcing": (reason) =>
        `${clue(reason.clue)}に合わせるには、いちばん高いビルより手前のビルがすべて見えなければなりません。`,
    },
    candidates: "残っているはずの候補",
    confirmed: (value) => `確定：${value}`,

    fixFirst: () => "直すとヒントが出ます。",
    none: "この盤面に出せるヒントはありません。",
    failed: (message) => `ヒントを出せませんでした（${message}）。`,
  },

  form,

  rules: {
    goal: "マスの埋め方",
    goalText: (
      <>
        どの行と列にも、1から<em>n</em>
        までの数字が1つずつ入るように、マスを埋めます（<em>n</em>
        は盤面の1辺のマスの数）。行は横の並び、列は縦の並びです。
      </>
    ),
    clues: "外の数字",
    cluesText: (
      <>
        マスの数字は、その高さのビルを表します。盤面の外の数字は、そこから行や列を見たときに
        <strong>見える</strong>
        ビルの数です。高いビルの後ろにある低いビルは、隠れて見えません。
      </>
    ),
    example: "例",
    exampleText: (
      <>
        色のついた行<strong className="font-mono">[2, 1, 4, 3]</strong>
        を、左から見てみます（外の数字は<strong>2</strong>）。
      </>
    ),
    exampleBuildings: [
      <>
        <strong>2</strong>：見える（いちばん手前）
      </>,
      <>
        <strong>1</strong>：2に隠れて見えない
      </>,
      <>
        <strong>4</strong>：見える（2より高い）
      </>,
      <>
        <strong>3</strong>：4に隠れて見えない
      </>,
    ],
    exampleResult: "見えるビルは2つなので、外の数字と合っています。",
    play: "操作",
    playTexts: [
      "マスをタップ（クリック）して選び、盤面の下にある数字を押すと、その数字が入ります。同じ数字をもう一度押すと消えます。",
      "その下の小さい数字では、空きマスにまだ入る数字を、メモとして書きとめられます。",
      "「自動」をオンにすると、どの空きマスにも、同じ行や列にまだない数字が候補として出ます。外の数字からわかることは、自分で見つけてください。小さい数字を押せば、候補をさらに消せます。",
      "候補が1つだけになったマスをダブルタップ（ダブルクリック）すると、その数字が入ります。",
      "数字の上にあるボタンを押すと、その数字が盤面でハイライトされます。盤面の数字を押しても同じです。ボタンの線は、その数字があといくつ残っているかを表します。",
    ],
    keyboard: "キーボード",
    keyboardText:
      "盤面をクリックするか、Tabキーで盤面に移り、矢印キーでマスを移動します。数字キーで数字が入り、Shiftを押しながら数字キーを押すとメモを書きます。Backspaceで消えます。Escで選択を外すと、数字キーでその数字をハイライトします。Ctrl+Zで元に戻します。",
  },
};
