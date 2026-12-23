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

/**
 * The board after its first deduction: the second row has its two rocks, so
 * the rest of it is paper.
 */
const CELLS = PUZZLE.givens.map((row, r): typeof row =>
  r === 1 ? [0, 1, 1, 0] : row,
);

const HIGHLIGHT = { lines: [{ row: 1 }] };

/** A guchopa puzzle with a first deduction drawn on it. */
export default function GuchopaRow() {
  const t = useText();
  const theme = useGuchopaTheme();
  return (
    <Board
      puzzle={PUZZLE}
      cells={CELLS}
      highlight={HIGHLIGHT}
      interactive={false}
      label={t.home.guchopaRow}
      theme={theme}
    />
  );
}
