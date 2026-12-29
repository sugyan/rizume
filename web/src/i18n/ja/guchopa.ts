import {
  handSymbols,
  type AppMessages,
  type Cell,
  type HelpMessages,
  type HintBar,
  type HintExclusion,
  type HintLineWays,
  type HintLink,
  type HintMessages,
  type HintPlacement,
  type HintWays,
  type Line,
  type Messages,
  type PaletteMessages,
  type RectangleHintMessages,
  type SignRelation,
  type Style,
  type SymbolSet,
  type ThreeHandHintMessages,
} from "../../../players/guchopa";
import type { Translation } from "../translation";
import { controls } from "./controls";
import { dialogs } from "./dialogs";
import { difficulties } from "./difficulties";
import { form } from "./form";
import { frame } from "./frame";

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

/** "グーかパー" or "グー・チョキ・パーのどれか". */
function anyOf(hands: readonly string[]): string {
  return hands.length > 2 ? `${hands.join("・")}のどれか` : hands.join("か");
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

/** Cells anywhere on the board: "1行2列・3行4列のマス". */
function cellsAnywhere(cells: readonly Cell[]): string {
  return `${cells.map(place).join("・")}のマス`;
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

/** Leads into a move of a what-if whose board does not show hands that were placed before it. */
function shownEmpty(cells: string): string {
  return `${cells}は、いったん空きに戻してあります。ここで使うのは、そのマスが埋まる前の盤面だからです。`;
}

/** Leads into a move of a what-if that fills cells which a move before it filled. */
function stillEmpty(cells: string): string {
  return `${cells}は、ここではまだ空いているものとして考えます。ここで使うのは、そのマスが埋まる前の盤面だからです。`;
}

/** What `neighbour`, the cell across a sign, would have to be. */
function across(
  neighbour: string,
  { relation, before, hand }: HintLink,
): string {
  switch (relation) {
    case "same":
      return `「=」でつながった${neighbour}も${hand}になります。`;
    case "beats":
      return `${neighbour}は${before}に勝つ${hand}になります。`;
    case "loses":
      return `${neighbour}は${before}に負ける${hand}になります。`;
  }
}

/**
 * Why a cell cannot hold a hand, without the end of the last sentence. The
 * cell is the one that was named before, or, `along` the signs, the one that
 * they have led to: then the neighbours have to be named without it.
 */
function barred(bar: HintBar, along: boolean): string {
  const beside = ({ cell, side }: Pick<HintLink, "cell" | "side">) =>
    along ? cellName(cell) : NEIGHBOURS[side];
  switch (bar.kind) {
    case "noted":
      return `${along ? `そのマスの${bar.hand}は、` : ""}すでに候補から消してあります`;
    case "quota":
      return (
        `${lineName(bar.line)}には、すでに${bar.hand}が${things(bar.count)}あり、` +
        `1つの${lineNoun(bar.line)}に入るのは${things(bar.count)}までです`
      );
    case "triple":
      return (
        `${lineName(bar.line)}の${placesIn(bar.line, bar.cells)}と合わせて、` +
        `${bar.hand}が3つ続いてしまいます`
      );
    case "differ":
      return `${beside(bar.neighbour)}が${bar.hand}なので、間の「×」に合わなくなります`;
    case "pair-quota":
      return (
        `「=」でつながった${beside(bar.neighbour)}も${bar.hand}になり、入りきりません。` +
        `${lineName(bar.line)}に入る${bar.hand}は、あと1つだけです`
      );
    case "pair-capped":
      return (
        `「=」でつながった${beside(bar.neighbour)}も${bar.hand}になり、` +
        `${lineName(bar.line)}の${placesIn(bar.line, [bar.cap])}と合わせて3つ続いてしまいます`
      );
  }
}

/** What a frame rules out, as a sentence. */
function ruledOut({ about, cells, hand }: HintExclusion): string {
  switch (about.kind) {
    case "cell":
      return `${hand}は入りません。`;
    case "place":
      return `${placesIn(about.line, cells)}には入りません。`;
    case "both":
      return `${cellsIn(about.line, cells)}に${hand}は入りません。`;
  }
}

/** The hands of each way in the order of its cells: "「グー・パー」か「パー・グー」". */
function wayNames(ways: HintWays["ways"]): string {
  return ways.map((hands) => `「${hands.join("・")}」`).join("か");
}

/** Supposes that a group is filled in one of these ways: "2・3列目が「グー・パー」だと". */
function supposed({ line, cells, ways }: HintWays): string {
  return cells.length === 1
    ? `${cellsIn(line, cells)}が${ways.map((hands) => hands.join("")).join("か")}だと`
    : `${groupPlaces(line, cells)}が${wayNames(ways)}だと`;
}

const threeHands: ThreeHandHintMessages = {
  lookForHands: (cell) =>
    `${cellName(cell)}を見てください。まだ入るのはどの手ですか？`,
  lookForPlaces: ({ line, hand, need }) =>
    `${lineName(line)}には、${hand}があと${things(need)}必要です。どこに入りますか？`,
  lookAndCount: ({ line, hand }) =>
    `${lineName(line)}を見て、${hand}の数を数えてください。`,
  winSign: ({ line, cells, from, hand, other, wins }) => {
    const [first, second] = cells;
    const to =
      first.row === from.row && first.col === from.col ? second : first;
    const winner = placesIn(line, [wins ? from : to]);
    return (
      `${lineName(line)}では、${placesIn(line, cells)}の間の記号が${winner}のほうに開いているので、` +
      `${winner}のマスが勝ちます。${cellsIn(line, [from])}は${hand}で、` +
      (wins
        ? `${hand}が勝つのは${other}です。`
        : `${hand}に勝つのは${other}です。`)
    );
  },

  excluded: (parts) => {
    const { bar } = parts;
    const [link] = parts.links;
    const out = ruledOut(parts);
    if (link !== undefined) {
      return `${out}入れると、${across(NEIGHBOURS[link.side], link)}でも、${barred(bar, true)}。`;
    }
    const looksBehind = bar.kind === "pair-quota" || bar.kind === "pair-capped";
    return `${out}${looksBehind ? "入れると、" : ""}${barred(bar, false)}。`;
  },
  excludedAlong: (parts) => [
    `${ruledOut(parts)}${parts.hand}を入れたとして、記号をたどってみます：`,
    parts.links.map((link) => across(cellName(link.cell), link)),
    `でも、${barred(parts.bar, true)}。`,
  ],
  excludedToo: ({ line, items }) => {
    const parts = items.map(
      ({ cell, hand }) => `${cellsIn(line, [cell])}の${hand}`,
    );
    return `これで、${listedApart(parts)}も消えます。`;
  },

  handsOf: (cell) => `${cellName(cell)}に入る手を考えます。`,
  handLeft: ({ out }) => `${listed(out)}は入らないので、残る手は1つです。`,
  mustBe: ({ cell, hand }) =>
    `だから、${cellName(cell)}は${hand}に決まります。`,
  cannotBe: ({ cell, hand }) =>
    `だから、${cellName(cell)}に${hand}は入りません。`,

  needs: ({ line, hand, count, need }) =>
    count === 0
      ? `${lineName(line)}にはまだ${hand}がなく、${things(need)}必要です。`
      : `${lineName(line)}には${hand}が${things(count)}あり、あと${things(need)}必要です。`,
  placesLeft: ({ line, cells, hand }) =>
    cells.length === 1
      ? `${hand}が入るマスは、${placesIn(line, cells)}しか残っていません。`
      : `${hand}が入るマスは${placesIn(line, cells)}だけで、` +
        `この${lineNoun(line)}に必要な数とちょうど同じです。`,
  placesRest: ({ line, cells, hand }) =>
    `${cellsIn(line, cells)}にも${hand}が入りますが、この先では使いません。`,

  groups: ({ line, hand, groups, singles }) => {
    const places = listedApart(groups.map((cells) => groupPlaces(line, cells)));
    return [
      groups.length === 1
        ? `${places}の空きマスは、記号でつながった1つの組です。1マスの手が決まれば、残りも決まります。`
        : `${places}の空きマスは、それぞれ記号でつながった組です。` +
          `組の中では、1マスの手が決まれば、残りも決まります。`,
      ...(singles ? ["ほかの空きマスは、1マスだけの組と考えます。"] : []),
      "どの組にも、はじめのマスの手によって3通りの埋め方があります。",
      `埋め方の横の数字は、そこに入る${hand}の数です。`,
    ].join("");
  },
  waysOut: "このうちのいくつかは、はじめから使えません：",
  wayOut: ({ line, cells, hands }) =>
    `だから、${groupPlaces(line, cells)}の${wayNames([hands])}は使えません。`,
  handsOut: (line) =>
    `${lineName(line)}には、すでに入らないとわかる手があります：`,
  countLead: ({ line, hand, need }) =>
    `${lineName(line)}には、${hand}がちょうどあと${things(need)}必要です。` +
    `枠で囲んだ埋め方では、数が合いません：`,
  miscounted: ({ hand, count, rest, excess, alone, ...group }) => {
    const lead = `${supposed(group)}、${hand}は`;
    if (excess && rest === 0)
      return `${lead}${things(count)}入ります。それだけで多すぎます。`;
    // Without the hand anywhere else, the ways that are too few bring all there is.
    if (alone || (!excess && rest === 0)) {
      const others = alone
        ? "ほかに空きマスはありません"
        : "ほかの空きマスには入りません";
      return `${lead}${count === 0 ? "1つも入らず" : `${things(count)}だけで`}、${others}。足りません。`;
    }
    const brings = count === 0 ? "入らず" : `${things(count)}入り`;
    const others = excess
      ? `ほかの空きマスに${count === 0 ? "" : "も"}少なくとも${things(rest)}入ります`
      : `ほかの空きマスには多くても${things(rest)}しか入りません`;
    return (
      `${lead}${brings}、${others}。` +
      `合わせて${things(count + rest)}で、${excess ? "多すぎます" : "足りません"}。`
    );
  },
  fits: ({ line, hand, need, total, grouped, out }) => {
    const alone = out ? `すでに${hand}が入らないとわかったマスを除いて、` : "";
    // The ways that are left to the groups are those without a hand that is out.
    const limits = grouped ? "組に残った埋め方だけを使って、" : alone;
    return (
      `${lineName(line)}には、${hand}があと${things(need)}必要です。` +
      `${limits}3つ続かないように入れる方法は、${total}通りしかありません：`
    );
  },
  fit: ({ line, cells, hand }) => `${placesIn(line, cells)}に${hand}`,
  neverThere: ({ line, cells, hand, total }) =>
    `${total === 1 ? "この入れ方では" : "どの入れ方でも"}、${placesIn(line, cells)}に${hand}は入りません。`,
  alwaysThere: ({ line, cells, hand, total }) =>
    `${total === 1 ? "この入れ方では" : "どの入れ方でも"}、${placesIn(line, cells)}に${hand}が入ります。`,
  unfitting: ({ total, line, cells, ways }) => {
    const names = `${groupPlaces(line, cells)}の${wayNames(ways)}`;
    return total === 1
      ? `この入れ方は、${names}には合いません。`
      : `${names}に合う入れ方は、この中にありません。`;
  },
  wayLeft: ({ line, cells, hands }) =>
    cells.length === 1
      ? `${cellsIn(line, cells)}に残る手は、${hands.join("")}だけです。`
      : `${groupPlaces(line, cells)}に残る埋め方は、${wayNames([hands])}だけです。`,
  groupName: ({ line, cells }) => groupPlaces(line, cells),
  way: ({ hands, hand, count, status }) => {
    const state = {
      possible: "使える",
      out: "はじめから使えない",
      refuted: "ここで消える",
    }[status];
    return `${hands.join("・")}：${hand}は${things(count)}、${state}`;
  },

  lineFit: ({ line, total, needs, signs, out, agreeing, losing }) => {
    const limits = [
      ...(signs ? ["印のついた記号に合わせ、"] : []),
      ...(out ? ["線で消した手を使わず、"] : []),
      "同じ手が3つ続かないようにすると、",
    ];
    const remarks = [
      ...(agreeing.length > 0
        ? [`${cellsIn(line, agreeing)}の手は、どの埋め方でも変わりません。`]
        : []),
      ...(losing > 0
        ? ["どの埋め方にも出てこない手は、そのマスには入りません。"]
        : []),
    ];
    return [
      `${lineName(line)}に入るのは、あと${neededHands(needs)}です。`,
      `${limits.join("")}埋め方は${total}通りしかありません。`,
      ...(total === 1 ? [] : remarks),
    ].join("");
  },
  conclusion: ({ line, placements, eliminations }) => {
    const out = eliminations.map(
      ({ hand, cells }) => `${cellsIn(line, cells)}に${hand}`,
    );
    const parts = [
      ...(placements.length > 0
        ? [
            `${taken(line, placements)}に${out.length > 0 ? "決まり" : "決まります"}`,
          ]
        : []),
      ...(out.length > 0 ? [`${out.join("、")}は入りません`] : []),
    ];
    return `だから、${parts.join("、")}。`;
  },

  shownEmpty: ({ cells }) => shownEmpty(cellsAnywhere(cells)),
  stillEmpty: ({ cells }) => stillEmpty(cellsAnywhere(cells)),
  brokenWinSign: ({ line, pair, winner, hands: [first, second] }) =>
    `すると、${lineName(line)}の${placesIn(line, pair)}の間の記号に合わなくなります。` +
    `この記号は${placesIn(line, [winner])}のほうに開いていますが、${first}は${second}に勝てません。`,
  noHandLead: (cell) =>
    `${cellName(cell)}を見てください。入る手が残っていません。`,
  noHand: () => "これで3つの手がすべて消えて、このマスには何も入れられません。",
  noPlace: ({ line, hand, need, free }) =>
    free === 0
      ? `これで${hand}の入るマスがなくなり、この${lineNoun(line)}は埋められません。`
      : `これで${hand}の入るマスは${things(free)}しか残りませんが、あと${things(need)}必要です。` +
        `この${lineNoun(line)}は埋められません。`,
};

/** How many of each hand a line needs: "3行目に入るのは、あとグー1つとパー2つです。". */
function stillNeeded({ line, needs }: HintLineWays): string {
  return `${lineName(line)}に入るのは、あと${neededHands(needs)}です。`;
}

/** What the ways to complete a line keep to, before the word for them. */
function limitsOf({ line, signs }: HintLineWays): string {
  const joined = signs.map(
    ({ sign, pair }) => `${placesIn(line, pair)}の間の${SIGNS[sign]}`,
  );
  const fitting = joined.length === 0 ? "" : `${listedApart(joined)}に合い、`;
  return `${fitting}同じ手が3つ続かない`;
}

/** Follows the number of the ways to complete a line. */
function agreed({ total }: HintLineWays): string {
  return total === 1
    ? ""
    : "印のついたマスの手は、どの埋め方でも変わりません。";
}

/** Along which of the three sides of a rectangle the hand changes: along those in `changes`. */
function changedAlong(changes: readonly Line[]): string {
  const places = listed(changes.map(lineName));
  switch (changes.length) {
    case 0:
      return "3つの辺のどこでも、手は変わりません。だから、";
    case 1:
      return `手が変わる辺は、${places}の1つだけです。だから、`;
    case 2:
      return `手が変わる辺は、${places}の2つです。2回変わると元に戻るので、`;
    default:
      return "3つの辺すべてで手が変わります。2回変わると元に戻り、3回目でもう一度変わるので、";
  }
}

const rectangle: RectangleHintMessages = {
  corners: ({ line, across, cells }) =>
    `${lineName(line)}の${placesIn(line, cells)}の空きマスと、${lineName(across)}の` +
    `同じ${"row" in line ? "列" : "行"}の空きマスは、長方形の4つの角になっています。` +
    `ほかの3つの辺から、${lineName(line)}の2マスが同じ手か違う手かがわかります。`,
  sideTitle: (current, total) => `長方形の辺（${current}/${total}）`,
  sign: ({ line, cells, sign }) =>
    `${lineName(line)}では、${cellsIn(line, cells)}が${SIGNS[sign]}でつながっているので、` +
    `${SIGN_MEANINGS[sign]}が入ります。`,
  equalPair: ({ line, cells, pair, next }) =>
    `${lineName(line)}では、${placesIn(line, pair)}の空きマスが「=」でつながっているので、` +
    `同じ手が入ります。すぐとなりの${placesIn(line, [next])}も同じ手だと、3つ続いてしまいます。` +
    `だから、${cellsIn(line, cells)}は違う手です。`,
  count: ({ line, cells, pairs, hands }) => {
    const ones = listed(hands.map((hand) => `${hand}1つ`));
    const places = pairs.map((pair) => placesIn(line, pair));
    if (places.length === 0) {
      return (
        `${lineName(line)}の空きマスは${placesIn(line, cells)}だけで、入るのはあと${ones}です。` +
        `だから、この2マスは違う手です。`
      );
    }
    return (
      `${lineName(line)}では、${listedApart(places)}の空きマスが` +
      (places.length === 1
        ? `「×」でつながっているので、${listed(hands)}が1つずつ入ります。`
        : `それぞれ「×」でつながっているので、どの組にも${listed(hands)}が1つずつ入ります。`) +
      `ほかの空きマスは${placesIn(line, cells)}だけで、残りは${ones}です。` +
      `だから、この2マスは違う手です。`
    );
  },
  list: ({ cells, relation, ...ways }) =>
    `${stillNeeded(ways)}${limitsOf(ways)}埋め方は、${ways.total}通りしかありません。` +
    `どの埋め方でも、${cellsIn(ways.line, cells)}は${SIGN_MEANINGS[relation]}です。`,
  relation: ({ line, cells, relation, changes }) =>
    `${changedAlong(changes)}${lineName(line)}の${cellsIn(line, cells)}は` +
    `${SIGN_MEANINGS[relation]}です。`,
  waysLeft: ({ cells, relation, ...ways }) =>
    `${stillNeeded(ways)}${cellsIn(ways.line, cells)}が${SIGN_MEANINGS[relation]}で、` +
    `${limitsOf(ways)}埋め方は、${ways.total}通り${ways.total === 1 ? "だけ" : ""}です。` +
    agreed(ways),
};

const hints: HintMessages = {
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
    rectangle: {
      name: "長方形",
      description:
        "空きマス4つを長方形の角として見ます。3つの辺からわかることで、残りの辺の2マスが同じ手か違う手かが決まります。",
    },
    "last-hand": {
      name: "残った手",
      description: "2つの手が入らないとわかったマスには、残りの手が入ります。",
    },
    "last-place": {
      name: "残った場所",
      description:
        "ある手の入るマスが、行や列に必要な数だけしか残っていないとき、そのすべてにその手が入ります。",
    },
    "linked-last-hand": {
      name: "残った手（記号の先）",
      description:
        "ある手を入れると、記号の先のマスに合う手がなくなることがあります。そのとき、その手は入りません。",
    },
    "linked-last-place": {
      name: "残った場所（記号の先）",
      description:
        "ある手を入れると記号の先のマスに合う手がなくなるなら、そこはその手の場所ではありません。",
    },
    "chained-last-hand": {
      name: "残った手（記号をたどる）",
      description:
        "ある手を入れて記号をいくつかたどると、その先で行き詰まることがあります。そのとき、その手は入りません。",
    },
    "chained-last-place": {
      name: "残った場所（記号をたどる）",
      description:
        "ある手を入れて記号をいくつかたどった先で行き詰まるなら、そこはその手の場所ではありません。",
    },
    "line-count": {
      name: "埋め方の数え上げ",
      description:
        "記号でつながった空きマスを、1つの組と考えます。それぞれの組にある手がいくつ入るかを数えて、数の合わない埋め方を消します。",
    },
    "hand-fit": {
      name: "1つの手の入れ方",
      description:
        "行や列に1つの手を入れる方法が数通りしかないときは、どれにも共通するところを探します。",
    },
    "line-fit": {
      name: "行や列全体の埋め方",
      description:
        "行や列の埋め方が数通りしかないときは、どれにも共通するところを探します。",
    },
    "long-line-fit": {
      name: "行や列全体の埋め方（4〜6通り）",
      description:
        "行や列の埋め方が4〜6通りのときも、どれにも共通するところを探します。",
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
  lineEnumeration: (ways) =>
    `${stillNeeded(ways)}${limitsOf(ways)}埋め方は、${ways.total}通りしかありません。` +
    agreed(ways),
  completion: (hands) => hands.join("・"),
  rectangle,

  assumptionTitle: "もし…",
  implicationTitle: (current, total) => `すると…（${current}/${total}）`,
  sameBoard: ({ line, cells }) => shownEmpty(cellsIn(line, cells)),
  sameCell: ({ line, cells }) => stillEmpty(cellsIn(line, cells)),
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
  threeHands,

  searching: "ヒントを探しています…",
  fixFirst: () => "直すとヒントが出ます。",
  stuckTitle: "ヒントはありません",
  stuck:
    "この盤面では、どの手筋を使っても次の一手が見つかりません。代わりに、印のついたマスの答えを見ることができます。",
  reveal: "答えを見る",
  revealed: ({ cell, hand }) => `${cellName(cell)}の答えは${hand}です。`,
  failed:
    "ヒントを出せませんでした。このまま続けて、あとでもう一度試してください。",
  unsupported: "この問題ではヒントを使えません。",
};

const help: Translation<HelpMessages> = {
  goal: (hands) =>
    `すべてのマスを${anyOf(hands)}で埋めます。どの問題にも解答は1つだけで、理詰めで解けます。`,
  rulesTitle: "ルール",
  noThree: "行でも列でも、同じ手が3つ以上続くことはありません。",
  noThreeExample: ({ fine, broken, hand }) =>
    `${lineName(fine)}はルールどおりです。${lineName(broken)}は${hand}が3つ続いています。`,
  balance: (hands) => `どの行と列にも、${listed(hands)}が同じ数ずつ入ります。`,
  balanceExample: ({ fine, line, hand, count, quota }) =>
    `${lineName(fine)}はルールどおりです。${lineName(line)}には${hand}が${things(count)}ありますが、` +
    `入るのは${things(quota)}までです。`,
  signs: "「=」の両どなりには同じ手が、「×」の両どなりには違う手が入ります。",
  winSigns: (wins) =>
    `「=」の両どなりには同じ手が入ります。ほかの記号は、勝つ手のほうに開いています。` +
    `${wins.map(({ winner, loser }) => `${winner}は${loser}に`).join("、")}勝ちます。`,
  winSignsExample: (signs) =>
    `開いているほうが勝つ手です：` +
    `${signs.map(({ line, winner }) => `${lineName(line)}は${winner}`).join("、")}。`,
  signsExample:
    "「=」の両どなりはどれも同じ手、「×」の両どなりはどれも違う手です。",
  playTitle: "操作",
  tap: (hands) =>
    `マスをタップ（クリック）するたびに、${hands.join("、")}、空きの順に変わります。`,
  select:
    "マスをタップ（クリック）して選び、盤面の下にある手を押すと、その手が入ります。同じ手をもう一度押すと消えます。",
  notes: (hands) => {
    const places = ["左", "真ん中", "右"];
    const placed = hands.map(
      (hand, index) => `${hand}は${places[index] ?? ""}`,
    );
    return (
      `「メモ」をオンにすると、空きマスにまだ入る手を、候補として書きとめられます。` +
      `手は小さく、それぞれ決まった場所に出ます：${placed.join("、")}です。`
    );
  },
  autoCandidates:
    "「候補を自動で表示」をオンにすると、どの空きマスにも、まだ入る手が候補として出ます。" +
    "その行や列にもう入らない手と、入れると3つ続いてしまう手は出ません。" +
    "記号からわかることは、自分で見つけてください。「メモ」をオンにすれば、候補をさらに消せます。",
  onlyCandidate:
    "候補が1つだけになったマスをダブルタップ（ダブルクリック）すると、その手が入ります。",
  givens: "はじめから入っている手は変えられません。",
  keyboard: (keys) => {
    const enter = keys.map(
      ({ hand, letter }, index) => `${index + 1}か${letter}で${hand}`,
    );
    return (
      `キーボードでは、矢印キーでマスを移動します。${enter.join("、")}が入り、` +
      `0かBackspaceで消えます。Ctrl+Zで元に戻します。`
    );
  },
  notesKeyboard:
    "Nでメモのオンとオフを切り替えます。オンのあいだは、同じキーでメモを書きます。",
  assistTitle: "行き詰まったら",
  liveFeedback: "ルールに合わない手には、その場で印がつきます。",
  check: "「チェック」は、解答と違う手に印をつけます。",
  hint:
    "「ヒント」は、次の一手を説明します。はじめに見る場所、続いて理由を示します。" +
    "そのまま盤面に反映することも、ヒントを閉じて自分で入れることもできます。",
  hintNotes:
    "入る手ではなく、入らない手がわかることもあります。反映すると、残った手がメモとしてマスに書き込まれます。",
};

const STYLES: Record<Style, string> = {
  mixed: "手と記号",
  "sign-heavy": "記号多め",
  classic: "手だけ",
};

const app: Translation<AppMessages> = {
  label: "問題",
  shownLabel: ({ size, style, difficulty, seed }) =>
    `問題：${form.sizeName(size)}、${STYLES[style]}、${difficulty ?? "難易度の指定なし"}、シード${seed}`,
  style: "手がかり",
  styleName: STYLES,
  loading: "読み込み中…",
  infoFailed: "問題を作るプログラムを起動できませんでした。",
  retry: "もう一度試す",
  nothingOffered: "いま作れる問題はありません。",
};

const palette: PaletteMessages = {
  label: "選んだマスに入れる手",
  hand: (hand) => hand,
  noteHand: (hand) => `${hand}のメモ`,
  erase: "消す",
  notes: "メモ",
  autoCandidates: "候補を自動で表示",
  notesSwitched: (on) =>
    on
      ? "メモをオンにしました。手は小さく書き込まれます。"
      : "メモをオフにしました。手はマスに入ります。",
  refused: ({ reason, hand }) => {
    switch (reason) {
      case "solved":
        return "この問題はもう解けています。";
      case "nothing-selected":
        return "先にマスを選んでください。";
      case "given":
        return "はじめから入っている手は変えられません。";
      case "filled":
        return "メモを書けるのは空きマスだけです。";
      case "nothing-to-erase":
        return "このマスには消すものがありません。";
      case "ruled-out":
        return `埋まっているマスから、ここに${hand ?? "この手"}は入らないとわかります。`;
      case "last-candidate":
        return `ここに残っている候補は${hand ?? "この手"}だけです。`;
    }
  },
  keyboardHelp:
    "Nでメモのオンとオフを切り替えます。オンのあいだは、同じキーでメモを書きます。",
};

const [rock, paper, scissors] = handSymbols.hands;

/**
 * The hands' names, which the texts below take from the symbols, and their
 * order in Japanese: グー, チョキ, パー.
 */
export const guchopaSymbols: SymbolSet = {
  hands: [
    { ...rock, label: "グー" },
    { ...paper, label: "パー" },
    { ...scissors, label: "チョキ" },
  ],
  order: [0, 2, 1],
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
 * The names of the choice between the two games are missing, since each game has
 * a page of its own here (docs/design.md, 3.2).
 */
export const guchopa: Translation<Messages> = {
  boardLabel: (size) => `盤面（${form.sizeName(size)}）`,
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
  difficulty: difficulties,
  ...frame,
  ...controls,
  ...dialogs,
  resetMessage: "入れた手がすべて消えます。元に戻せません。",
  resetMessageWithNotes: "入れた手とメモがすべて消えます。元に戻せません。",
  leaveMessage: "この盤面に入れた手は失われます。",
  leaveMessageWithNotes: "この盤面に入れた手とメモは失われます。",
  palette,
  hints,
  help,
  form,
  app,
};
