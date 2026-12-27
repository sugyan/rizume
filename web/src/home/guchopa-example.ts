import type { Grid, Puzzle } from "../../players/guchopa";

/**
 * The guchopa puzzle that the top page draws: the easy 4×4 that guchopa's own
 * rules explain (its docs/rules.md).
 */
export const PUZZLE: Puzzle = {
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

/** The solution of {@link PUZZLE}: 0 is rock, 1 is paper. */
export const SOLUTION: Grid = [
  [1, 0, 0, 1],
  [0, 1, 1, 0],
  [0, 1, 0, 1],
  [1, 0, 1, 0],
];
