import { describe, expect, it } from "vitest";
import type { HintAction, HintReason, Technique } from "../engine/types";
import { defaultMessages } from "./default-messages";

const { hint } = defaultMessages;

// Every kind of reason, with where it says to look, and its sentence.
const REASONS: [reason: HintReason, place: string, text: string][] = [
  [
    { kind: "single-candidate", row: 1, col: 2 },
    "Look at R2C3.",
    "R2C3 has only one remaining candidate.",
  ],
  [
    { kind: "unique-in-line", line: { row: 0 }, value: 5 },
    "Look at row 1.",
    "5 can only go in one cell of row 1.",
  ],
  [
    { kind: "unique-in-line", line: { col: 3 }, value: 5 },
    "Look at column 4.",
    "5 can only go in one cell of column 4.",
  ],
  [
    {
      kind: "set-in-line",
      line: { row: 1 },
      cells: [
        [1, 0],
        [1, 2],
      ],
      values: [1, 2],
    },
    "Look at row 2.",
    "In row 2, the values {1, 2} are confined to R2C1, R2C3.",
  ],
  [
    {
      kind: "fish-pattern",
      value: 3,
      base_lines: [{ row: 0 }, { row: 2 }],
      cover_lines: [{ col: 1 }, { col: 4 }],
    },
    "Look where 3 can go in row 1, row 3.",
    "Fish pattern on value 3: candidates in row 1, row 3 are covered by column 2, column 5.",
  ],
  [
    { kind: "permutation-elimination", line: { col: 0 }, clue: { top: 0 } },
    "Look at column 1 from its top clue.",
    "Permutation reasoning on column 1 (top clue of column 1) rules out the eliminated candidates.",
  ],
  [
    {
      kind: "dual-clue-permutation-elimination",
      line: { col: 1 },
      clue_a: { top: 1 },
      clue_b: { bottom: 1 },
    },
    "Look at column 2 from both of its clues.",
    "Combining top clue of column 2 and bottom clue of column 2 on column 2 rules out the eliminated candidates.",
  ],
  [
    {
      kind: "dual-clue-permutation-elimination",
      line: { row: 2 },
      clue_a: { left: 2 },
      clue_b: { right: 2 },
    },
    "Look at row 3 from both of its clues.",
    "Combining left clue of row 3 and right clue of row 3 on row 3 rules out the eliminated candidates.",
  ],
  [
    {
      kind: "xy-chain-elimination",
      chain: [
        [0, 0],
        [2, 0],
        [2, 2],
      ],
      eliminated_value: 3,
    },
    "Follow the candidates along R1C1 → R3C1 → R3C3.",
    "XY-Chain R1C1 → R3C1 → R3C3 forces 3 into one of its endpoints, eliminating it from cells seeing both ends.",
  ],
  [
    {
      kind: "als-xz-elimination",
      als_a: [
        [1, 0],
        [1, 1],
      ],
      als_b: [
        [2, 0],
        [2, 4],
      ],
      rcc_value: 5,
      eliminated_value: 4,
    },
    "Look at the groups {R2C1, R2C2} and {R3C1, R3C5}.",
    "ALS-XZ: groups {R2C1, R2C2} and {R3C1, R3C5} link through 5, forcing 4 into one of them — so 4 is removed from cells seeing both.",
  ],
  [
    {
      kind: "forcing-chain-elimination",
      assumed_cell: [1, 2],
      assumed_value: 4,
    },
    "Look at R2C3.",
    "Assuming 4 at R2C3 leads to a contradiction, so it can be eliminated.",
  ],
  [
    { kind: "initial-clue-constraint", clue: { bottom: 1 } },
    "Look at the bottom clue of column 2.",
    "The bottom clue of column 2 forces this elimination from the start.",
  ],
  [
    { kind: "visibility-forcing", line: { row: 2 }, clue: { left: 2 } },
    "Look at row 3 from its left clue.",
    "Visibility analysis on row 3 (left clue of row 3) forces this constraint.",
  ],
];

describe("a hint's reason", () => {
  type Tell = (reason: HintReason) => string;

  it.each(REASONS)("$kind", (reason, place, text) => {
    expect((hint.places[reason.kind] as Tell)(reason)).toBe(place);
    expect((hint.reasons[reason.kind] as Tell)(reason)).toBe(text);
  });
});

describe("a hint's actions", () => {
  const eliminate = (row: number, col: number, value: number): HintAction => ({
    kind: "eliminate",
    row,
    col,
    value,
  });

  it("tells what is placed", () => {
    expect(hint.actions([{ kind: "place", row: 1, col: 2, value: 3 }])).toBe(
      "Place 3 at R2C3",
    );
  });

  it("tells what is eliminated", () => {
    expect(hint.actions([eliminate(0, 0, 4), eliminate(1, 1, 5)])).toBe(
      "Eliminate 4 from R1C1, Eliminate 5 from R2C2",
    );
  });
});

describe("the techniques", () => {
  it("have a name of their own each, and a description", () => {
    const names = Object.keys(hint.techniques) as Technique[];
    expect(Object.keys(hint.descriptions).sort()).toEqual([...names].sort());
    expect(new Set(Object.values(hint.techniques)).size).toBe(names.length);
  });
});
