import { Board, type Puzzle } from "guchopa-player";
import { useGuchopaTheme } from "../appearance";
import { useText } from "../i18n/language";

/** The easy 4×4 puzzle that guchopa's own rules explain (its docs/rules.md). */
const PUZZLE: Puzzle = {
  rules: { hands: 2 },
  size: 4,
  givens: [
    [null, null, null, null],
    [0, null, null, 0],
    [null, null, null, 1],
    [null, null, null, null],
  ],
  signs: {
    right: [
      [null, null, null],
      [null, null, null],
      [null, null, null],
      [null, null, "differ"],
    ],
    down: [
      [null, null, null, null],
      [null, "same", null, null],
      [null, null, null, "differ"],
    ],
  },
};

/** The second row, which has its two rocks, so the rest of it is paper. */
const HIGHLIGHT = {
  lines: [{ row: 1 }],
  ghosts: [1, 2].map((col) => ({
    kind: "place" as const,
    cell: { row: 1, col },
    hand: 1 as const,
  })),
};

/** A guchopa puzzle with a first deduction drawn on it. */
export default function GuchopaRow() {
  const t = useText();
  const theme = useGuchopaTheme();
  return (
    <Board
      puzzle={PUZZLE}
      highlight={HIGHLIGHT}
      interactive={false}
      label={t.home.guchopaRow}
      theme={theme}
    />
  );
}
