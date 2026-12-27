import type { Messages } from "../../../players/zebra-loop";
import { describe, expect, it } from "vitest";
import { english } from "../texts";
import { translated } from "../translation";
import { zebraLoop } from "./zebra-loop";

const original = english["zebra-loop"].messages;
const messages = translated(original, zebraLoop);

type Hints = Messages["hints"];

/** The numbers in a text of either language. */
function numbersIn(text: string): string[] {
  return [...text.matchAll(/\d+/g)].map(([number]) => number);
}

// Every kind of sentence a hint has, put together as the player does it.
const SENTENCES: [name: string, sentence: (hints: Hints) => string][] = [
  ["a full cell", (h) => h.fullCell(h.cell(2, 3), 2)],
  [
    "two open sides, both still open",
    (h) => h.twoOpenSides(h.cell(1, 4), ["cross", "frame"], 2),
  ],
  ["two open sides, one a line", (h) => h.twoOpenSides(h.cell(1, 4), [], 1)],
  ["an early loop", (h) => h.noEarlyLoop(h.sideInRow(2, 3), 8, 14)],
  [
    "a count that is reached",
    (h) =>
      h.lineCount(h.lineWithCountAt(true, 4, 2), 4, {
        drawn: 4,
        open: 2,
        case: "reached",
      }),
  ],
  [
    "a count that needs every open place",
    (h) =>
      h.lineCount(h.lineWithCountAt(false, 6, 3), 6, {
        drawn: 3,
        open: 3,
        case: "needs-all",
      }),
  ],
  [
    "the count of a row that is reached",
    (h) =>
      h.rowCount({
        row: h.row(false, 2),
        column: false,
        cells: 5,
        black: true,
        crossed: [
          ["above", 4],
          ["below", 0],
        ],
        joins: 3,
        drawn: 3,
        open: 1,
        case: "reached",
      }),
  ],
  [
    "the count of a column at the edge",
    (h) =>
      h.rowCount({
        row: h.row(true, 1),
        column: true,
        cells: 6,
        black: false,
        crossed: [
          ["left", null],
          ["right", 4],
        ],
        joins: 4,
        drawn: 1,
        open: 3,
        case: "needs-all",
      }),
  ],
  ["the ways through a cell", (h) => h.waysThrough(h.cell(4, 2), 10, 14)],
  ["two ways in", (h) => h.twoWaysIn(7, 29, 1)],
  [
    "the shades at a grid line, evenly shared",
    (h) =>
      h.lineColours({
        line: h.lineWithCountAt(true, 4, 3),
        count: 4,
        half: "left",
        dark: 9,
        light: 9,
        black: false,
        colour: "dark",
        need: 2,
        drawn: 2,
        open: 3,
        case: "reached",
      }),
  ],
  [
    "the shades at a grid line, with more light cells",
    (h) =>
      h.lineColours({
        line: h.lineWithCountAt(false, 6, 2),
        count: 6,
        half: "below",
        dark: 11,
        light: 12,
        black: true,
        colour: "light",
        need: 4,
        drawn: 1,
        open: 3,
        case: "needs-all",
      }),
  ],
  [
    "the shades of an area that no line has left yet",
    (h) =>
      h.areaColours(
        h.rectangle(1, 2, 3, 4),
        { dark: 2, light: 2, black: false },
        {
          dark: { need: 1, drawn: 0, open: 1, case: "needs-all" },
          light: { need: 1, drawn: 0, open: 3, case: null },
        },
      ),
  ],
  [
    "the shades of an area with more dark cells",
    (h) =>
      h.areaColours(
        h.part(5),
        { dark: 3, light: 2, black: false },
        {
          dark: { need: 3, drawn: 2, open: 2, case: null },
          light: { need: 1, drawn: 1, open: 2, case: "reached" },
        },
      ),
  ],
  [
    "a what-if in rounds",
    (h) =>
      h.whatIf(
        h.sideInColumn(5, 1),
        "line",
        [
          [
            {
              technique: "line-count",
              lines: 0,
              crosses: 3,
              line: h.lineWithCountAt(false, 2, 1),
            },
            {
              technique: "full-cell",
              lines: 0,
              crosses: 1,
              place: h.sideInRow(2, 4),
            },
          ],
          [{ technique: "two-open-sides", lines: 2, crosses: 0 }],
        ],
        {
          kind: "count-exceeded",
          line: h.lineBetweenColumns(4),
          drawn: 5,
          before: 3,
        },
      ),
  ],
  [
    "a what-if that breaks a rule at once",
    (h) =>
      h.whatIf(h.sideInRow(6, 1), "cross", [], {
        kind: "early-loop",
        cells: 12,
        missed: 24,
      }),
  ],
  [
    "a what-if with too many lines",
    (h) =>
      h.whatIf(h.sideInRow(6, 1), "line", [], {
        kind: "too-many-lines",
        cell: h.cell(6, 2),
        lines: 3,
      }),
  ],
  [
    "a what-if with too few places",
    (h) =>
      h.whatIf(h.sideInRow(6, 1), "cross", [], {
        kind: "count-out-of-reach",
        line: h.lineWithCountAt(true, 4, 1),
        drawn: 2,
        open: 1,
      }),
  ],
  ["mistakes", (h) => h.mistakes(2, 3)],
  ["a mark of the solution", (h) => h.reveal(h.sideInRow(3, 2), "line")],
];

describe("a hint of Zebra Loop in Japanese", () => {
  it.each(SENTENCES)(
    "has every number of the English one: %s",
    (_, sentence) => {
      const text = sentence(messages.hints);
      expect(text).not.toMatch(/[a-z]/i);
      expect(numbersIn(text), text).toEqual(
        expect.arrayContaining(numbersIn(sentence(original.hints))),
      );
    },
  );

  it("names each kind of obstacle once, whatever their order", () => {
    const { hints } = messages;
    expect(
      hints.twoOpenSides(hints.cell(1, 1), ["cross", "wall", "cross"], 2),
    ).toBe(
      "1行1列のマスには、通れる辺が2本しかありません（壁と×がある方向へは進めません）。輪はその両方を通るので、2本とも線です。",
    );
  });
});

describe("the board of Zebra Loop in Japanese", () => {
  it("counts only what is wrong", () => {
    expect(messages.checkSome(1, 0)).toBe(
      "間違っている線が1本あります。点線の丸で囲んであります。",
    );
    expect(messages.checkSome(0, 2)).toBe(
      "間違っている×が2か所あります。点線の丸で囲んであります。",
    );
    expect(messages.checkSome(1, 2)).toBe(
      "間違っている線が1本、×が2か所あります。点線の丸で囲んであります。",
    );
  });

  it("names the grid line and the shades of a number that is split", () => {
    const { hints, splitLead, splitKind } = messages;
    expect(splitLead(hints.lineWithCountAt(true, 4, 2))).toBe(
      "数字4の格子線（2列目と3列目の間）の色ごとの内訳：",
    );
    expect([splitKind(true, true), splitKind(false, false)]).toEqual([
      "左が濃いマス：",
      "上が薄いマス：",
    ]);
  });

  it("takes the same seeds as in English", () => {
    expect(numbersIn(messages.seedInvalid)).toEqual(
      numbersIn(original.seedInvalid),
    );
  });
});
