import type { Hand, Puzzle, Rules, Sign } from "../engine/types";
import type { Messages } from "../messages";
import {
  quota,
  violationMarks,
  violations,
  type ViolationMarks,
} from "../state/rules";
import { handsInOrder } from "../symbols/order";
import type { SymbolSet } from "../symbols/types";

/** A board that shows a rule at work in its first three rows. */
export interface HelpPicture {
  puzzle: Puzzle;
  /** The hands on the board. */
  cells: (Hand | null)[][];
  /** The rule violations on the board, marked as the player marks them. */
  marks: ViolationMarks;
  /** Says in words what the picture shows. */
  caption: string;
}

/** One rule of a game: its text and a picture of it. */
export interface HelpRule {
  /** A stable name for the rule, for keys and tests. */
  id: string;
  text: string;
  picture: HelpPicture;
}

/** The sign on an edge of a drawing: the row and the column of its first cell, and the sign. */
type Placed = readonly [row: number, col: number, sign: Sign];

const HANDS: Record<string, Hand | null> = { ".": null, R: 0, P: 1, S: 2 };

/**
 * The side of the board in the pictures of each game. On the smaller boards,
 * 4×4 with two hands and 6×6 with three, a line holds every hand only twice:
 * three equal hands in a row are one too many as well, and the first rule
 * never decides anything.
 */
const SIZE = { 2: 6, 3: 9 } as const;

/**
 * A board from its first rows, in the letters `.`, `R`, `P` and `S`, with signs
 * on some edges. The rows that are not given are empty.
 */
function draw(
  rules: Rules,
  rows: readonly string[],
  signs: { right?: readonly Placed[]; down?: readonly Placed[] } = {},
): Pick<HelpPicture, "puzzle" | "cells" | "marks"> {
  const size = SIZE[rules.hands];
  const empty = <T>(height: number, width: number): (T | null)[][] =>
    Array.from({ length: height }, () =>
      Array.from({ length: width }, () => null),
    );
  const cells = empty<Hand>(size, size).map((row, r) =>
    row.map((_, c) => HANDS[rows[r]?.[c] ?? "."] ?? null),
  );
  const right = empty<Sign>(size, size - 1);
  const down = empty<Sign>(size - 1, size);
  for (const [row, col, sign] of signs.right ?? [])
    (right[row] ?? [])[col] = sign;
  for (const [row, col, sign] of signs.down ?? [])
    (down[row] ?? [])[col] = sign;
  // The hands are entries, not givens: a picture shows a board in play.
  const puzzle: Puzzle = {
    rules,
    size,
    givens: empty(size, size),
    signs: { right, down },
  };
  return {
    puzzle,
    cells,
    marks: violationMarks(violations(puzzle, cells), cells),
  };
}

/**
 * The rules of the two-hand game. In the first two pictures the first row
 * keeps both rules and the third one breaks the one that the picture is about,
 * and no other.
 */
function twoHandRules(
  rules: Rules,
  symbols: SymbolSet,
  messages: Messages,
): HelpRule[] {
  const { help } = messages;
  const name = (hand: Hand) => symbols.hands[hand].label;
  const fine = { row: 0 };
  const broken = { row: 2 };

  const noThree = draw(rules, ["RRPPRP", "......", "RPPPRR"]);
  const balance = draw(rules, ["RPRPRP", "......", "RPRRPR"]);
  const signs = draw(rules, ["RR.PR.", "..P..R", "..P..P"], {
    right: [
      [0, 0, "same"],
      [0, 3, "differ"],
    ],
    down: [
      [1, 2, "same"],
      [1, 5, "differ"],
    ],
  });

  return [
    {
      id: "no-three",
      text: help.noThree,
      picture: {
        ...noThree,
        caption: help.noThreeExample({ fine, broken, hand: name(1) }),
      },
    },
    {
      id: "balance",
      text: help.balance([name(0), name(1)]),
      picture: {
        ...balance,
        caption: help.balanceExample({
          fine,
          line: broken,
          hand: name(0),
          count: 4,
          quota: quota(rules, balance.puzzle.size),
        }),
      },
    },
    {
      id: "signs",
      text: help.signs,
      picture: { ...signs, caption: help.signsExample },
    },
  ];
}

/**
 * The rules of the three-hand game, with pictures as above. The last one shows
 * every pair of different hands with its winner, and the sign between them in
 * both directions.
 */
function threeHandRules(
  rules: Rules,
  symbols: SymbolSet,
  messages: Messages,
): HelpRule[] {
  const { help } = messages;
  const name = (hand: Hand) => symbols.hands[hand].label;
  const fine = { row: 0 };
  const broken = { row: 2 };

  const noThree = draw(rules, ["RRPSSPRPS", ".........", "SPPPRRSSR"]);
  const balance = draw(rules, ["RPSRPSRPS", ".........", "RPRSPRSPR"]);
  const signs = draw(rules, ["PR......P", "...SP...S", "RR....RS."], {
    right: [
      [0, 0, "first-wins"],
      [1, 3, "first-wins"],
      [2, 0, "same"],
      [2, 6, "first-wins"],
    ],
    down: [[0, 8, "second-wins"]],
  });

  return [
    {
      id: "no-three",
      text: help.noThree,
      picture: {
        ...noThree,
        caption: help.noThreeExample({ fine, broken, hand: name(1) }),
      },
    },
    {
      id: "balance",
      text: help.balance(handsInOrder(rules, symbols).map(name)),
      picture: {
        ...balance,
        caption: help.balanceExample({
          fine,
          line: broken,
          hand: name(0),
          count: 4,
          quota: quota(rules, balance.puzzle.size),
        }),
      },
    },
    {
      id: "signs",
      text: help.winSigns([
        { winner: name(1), loser: name(0) },
        { winner: name(2), loser: name(1) },
        { winner: name(0), loser: name(2) },
      ]),
      picture: {
        ...signs,
        caption: help.winSignsExample([
          { line: { row: 0 }, winner: name(1) },
          { line: { row: 1 }, winner: name(2) },
          { line: { row: 2 }, winner: name(0) },
        ]),
      },
    },
  ];
}

/** The rules of a game as texts with pictures. */
export function helpRules(
  rules: Rules,
  symbols: SymbolSet,
  messages: Messages,
): HelpRule[] {
  switch (rules.hands) {
    case 2:
      return twoHandRules(rules, symbols, messages);
    case 3:
      return threeHandRules(rules, symbols, messages);
  }
}
