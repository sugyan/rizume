import type { HintAction, HintReason } from "../../../players/skyscrapers";
import { describe, expect, it } from "vitest";
import { english } from "../texts";
import { translated } from "../translation";
import { skyscrapers } from "./skyscrapers";

const { hint } = translated(english.skyscrapers.messages, skyscrapers);

// Every kind of reason, with where it says to look, and its sentence.
const REASONS: [reason: HintReason, place: string, text: string][] = [
  [
    { kind: "single-candidate", row: 1, col: 2 },
    "2行3列を見てください。",
    "2行3列は、候補が1つしか残っていません。",
  ],
  [
    { kind: "unique-in-line", line: { row: 0 }, value: 5 },
    "1行目を見てください。",
    "1行目で5が入るマスは1つだけです。",
  ],
  [
    { kind: "unique-in-line", line: { col: 3 }, value: 5 },
    "4列目を見てください。",
    "4列目で5が入るマスは1つだけです。",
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
    "2行目を見てください。",
    "2行目の1・2は、2行1列・2行3列に入ると決まっています。",
  ],
  [
    {
      kind: "fish-pattern",
      value: 3,
      base_lines: [{ row: 0 }, { row: 2 }],
      cover_lines: [{ col: 1 }, { col: 4 }],
    },
    "1行目・3行目で、3が入る場所を見てください。",
    "1行目・3行目で3が入る場所は、2列目・5列目だけです。だから、その列のほかのマスに3は入りません。",
  ],
  [
    {
      kind: "fish-pattern",
      value: 3,
      base_lines: [{ col: 1 }, { col: 4 }],
      cover_lines: [{ row: 0 }, { row: 2 }],
    },
    "2列目・5列目で、3が入る場所を見てください。",
    "2列目・5列目で3が入る場所は、1行目・3行目だけです。だから、その行のほかのマスに3は入りません。",
  ],
  [
    { kind: "permutation-elimination", line: { col: 0 }, clue: { top: 0 } },
    "1列目と、1列目の上の数字を見てください。",
    "1列目の上の数字に合う並びを考えると、次の候補はどれにも出てきません。",
  ],
  [
    {
      kind: "dual-clue-permutation-elimination",
      line: { col: 1 },
      clue_a: { top: 1 },
      clue_b: { bottom: 1 },
    },
    "2列目と、その上と下の数字を見てください。",
    "2列目の上と下の数字の両方に合う並びを考えると、次の候補はどれにも出てきません。",
  ],
  [
    {
      kind: "dual-clue-permutation-elimination",
      line: { row: 2 },
      clue_a: { left: 2 },
      clue_b: { right: 2 },
    },
    "3行目と、その左と右の数字を見てください。",
    "3行目の左と右の数字の両方に合う並びを考えると、次の候補はどれにも出てきません。",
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
    "1行1列→3行1列→3行3列と、候補を順にたどってください。",
    "1行1列→3行1列→3行3列とたどると、両端のどちらかに必ず3が入ります。だから、両端のどちらとも同じ行か列にあるマスに3は入りません。",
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
    "「2行1列・2行2列」と「3行1列・3行5列」の2組を見てください。",
    "「2行1列・2行2列」と「3行1列・3行5列」の2組は、5でつながっています。どちらかの組に必ず4が入るので、両方の組と同じ行か列にあるマスに4は入りません。",
  ],
  [
    {
      kind: "forcing-chain-elimination",
      assumed_cell: [1, 2],
      assumed_value: 4,
    },
    "2行3列を見てください。",
    "2行3列を4と仮定すると矛盾するので、4は入りません。",
  ],
  [
    { kind: "initial-clue-constraint", clue: { bottom: 1 } },
    "2列目の下の数字を見てください。",
    "2列目の下の数字から、次の候補は最初から消せます。",
  ],
  [
    { kind: "visibility-forcing", line: { row: 2 }, clue: { left: 2 } },
    "3行目と、3行目の左の数字を見てください。",
    "3行目の左の数字に合わせるには、いちばん高いビルより手前のビルがすべて見えなければなりません。",
  ],
  [
    { kind: "visibility-forcing", line: { row: 3 }, clue: { right: 3 } },
    "4行目と、4行目の右の数字を見てください。",
    "4行目の右の数字に合わせるには、いちばん高いビルより手前のビルがすべて見えなければなりません。",
  ],
];

describe("a hint of Skyscrapers in Japanese", () => {
  type Tell = (reason: HintReason) => string;

  it.each(REASONS)(
    "says where to look and why: $kind",
    (reason, place, text) => {
      expect((hint.places[reason.kind] as Tell)(reason)).toBe(place);
      expect((hint.reasons[reason.kind] as Tell)(reason)).toBe(text);
    },
  );

  it("tells what is placed", () => {
    expect(hint.actions([{ kind: "place", row: 1, col: 2, value: 3 }])).toBe(
      "2行3列に3を入れる",
    );
  });

  it("tells what is eliminated a cell at a time", () => {
    const eliminate = (
      row: number,
      col: number,
      value: number,
    ): HintAction => ({
      kind: "eliminate",
      row,
      col,
      value,
    });
    expect(
      hint.actions([
        eliminate(0, 0, 4),
        eliminate(0, 0, 5),
        eliminate(0, 1, 5),
        eliminate(1, 1, 5),
      ]),
    ).toBe(
      "1行1列の候補から4・5を消す、1行2列の候補から5を消す、2行2列の候補から5を消す",
    );
  });
});
