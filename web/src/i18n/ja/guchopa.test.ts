import {
  hintFrames,
  stuckFrame,
  type CellDescription,
  type HintPiece,
} from "../../../players/guchopa";
import {
  allSampleSteps,
  threeHandSampleSteps,
} from "../../../players/guchopa/testing";
import { describe, expect, it } from "vitest";
import { english } from "../texts";
import { translated } from "../translation";
import { guchopa, guchopaSymbols } from "./guchopa";

const original = english.guchopa;
const messages = translated(original.messages, guchopa);
const japanese = { messages, symbols: guchopaSymbols };

/** The names of the three hands in both languages. */
const HANDS = original.symbols.hands.map(({ label }, hand) => ({
  english: label,
  japanese: guchopaSymbols.hands[hand].label,
}));

// A row, a column or a list of them: "columns 2, 3 and 5", "rows 2 to 4",
// "2・3・5列目", "2〜4行目".
const ENGLISH_PLACES = /\b(row|column)s? (\d+(?:(?:, | and | to |–)\d+)*)/gi;
const JAPANESE_PLACES = /(\d+(?:[・〜]\d+)*)(行|列)目/g;
const JAPANESE_CELL = /(\d+)行(\d+)列/g;

/** The rows, the columns and the hands that a text of either language names. */
function named(text: string): string[] {
  const all = (noun: string, list: string) =>
    [...list.matchAll(/\d+/g)].map(([number]) => `${noun} ${number}`);
  return [
    ...new Set([
      ...[...text.matchAll(ENGLISH_PLACES)].flatMap(([, noun, list]) =>
        all(noun.toLowerCase(), list),
      ),
      ...[...text.matchAll(JAPANESE_PLACES)].flatMap(([, list, noun]) =>
        all(noun === "行" ? "row" : "column", list),
      ),
      ...[...text.matchAll(JAPANESE_CELL)].flatMap(([, row, col]) => [
        ...all("row", row),
        ...all("column", col),
      ]),
      ...HANDS.filter(
        (hand) =>
          text.toLowerCase().includes(hand.english) ||
          text.includes(hand.japanese),
      ).map((hand) => hand.english),
    ]),
  ].sort();
}

/** The numbers of a text that are no places. */
function counted(text: string): string[] {
  const rest = [ENGLISH_PLACES, JAPANESE_PLACES, JAPANESE_CELL].reduce(
    (left, places) => left.replaceAll(places, ""),
    text,
  );
  return [...rest.matchAll(/\d+/g)].map(([number]) => number);
}

/** Everything a piece of a frame says. */
function textsOf(piece: HintPiece): string[] {
  switch (piece.kind) {
    case "text":
    case "conclusion":
      return [piece.text];
    case "list":
      return piece.items;
    case "completions":
    case "fits":
      return piece.rows.map(({ label }) => label);
    case "units":
      return piece.units.flatMap(({ name, ways }) => [
        name,
        ...ways.map(({ label }) => label),
      ]);
  }
}

describe("a hint of guchopa in Japanese", () => {
  it.each([...allSampleSteps, ...Object.values(threeHandSampleSteps)])(
    "names the cells, the hands and the numbers of the English one: $name",
    ({ fixture, cells, step }) => {
      const { puzzle } = fixture;
      const texts = (words: typeof original) =>
        hintFrames(step, { puzzle, cells, ...words }).map(({ pieces }) =>
          pieces.flatMap(textsOf),
        );
      const expected = texts(original).flat();
      const told = texts(japanese).flat();
      expect(told).toHaveLength(expected.length);
      told.forEach((text, at) => {
        expect(text).not.toMatch(/[a-z]/i);
        expect(named(text), text).toEqual(named(expected[at]));
        expect(counted(text), text).toEqual(
          expect.arrayContaining(counted(expected[at])),
        );
      });
    },
  );

  it("offers the answer of a cell when no step is found", () => {
    const { title, pieces } = stuckFrame({ row: 0, col: 1 }, messages);
    expect([title, ...pieces.flatMap(textsOf)].join("")).not.toMatch(/[a-z]/i);
  });
});

describe("the hands in Japanese", () => {
  it("stand in the order in which they are said", () => {
    const { hands, order } = guchopaSymbols;
    expect(order?.map((hand) => hands[hand].label)).toEqual([
      "グー",
      "チョキ",
      "パー",
    ]);
  });
});

describe("the board of guchopa in Japanese", () => {
  it("describes a cell with everything that belongs to it", () => {
    const cell: CellDescription = {
      row: 1,
      col: 2,
      hand: null,
      candidates: [],
      given: false,
      flagged: false,
      conflict: false,
      signs: [],
    };
    expect(messages.cellLabel(cell)).toBe("2行3列、空き");
    expect(
      messages.cellLabel({
        ...cell,
        hand: "グー",
        given: true,
        conflict: true,
        signs: [{ relation: "same", neighbour: "right" }],
      }),
    ).toBe("2行3列、グー、はじめからある手、ルール違反。右のマスと同じ手");
  });

  it("counts what was used to solve a puzzle", () => {
    expect(messages.solvedDetail({ checks: 0, hints: 0 })).toBe(
      "チェックもヒントも使わずに解きました。",
    );
    expect(messages.solvedDetail({ checks: 1, hints: 2 })).toBe(
      "チェックを1回、ヒントを2回使いました。",
    );
  });
});
