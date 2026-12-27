import type { Grid, Puzzle } from "../../players/guchopa";

/**
 * The puzzle with three hands that the top page draws: the easy 6×6 that
 * guchopa's own rules explain (its docs/rules.md).
 */
export const PUZZLE: Puzzle = {
  rules: { hands: 3 },
  size: 6,
  givens: [
    [null, 2, null, null, 0, null],
    [null, null, null, null, 2, 0],
    [null, null, null, null, null, null],
    [null, null, null, 1, null, 2],
    [null, null, null, null, null, null],
    [1, null, 0, null, null, null],
  ],
  signs: {
    right: [
      ["same", null, null, null, "same"],
      [null, null, null, null, null],
      ["same", null, "same", null, null],
      [null, null, null, "first-wins", null],
      [null, null, null, "second-wins", null],
      [null, null, null, null, null],
    ],
    down: [
      [null, null, null, null, null, null],
      [null, null, "second-wins", null, null, null],
      [null, null, null, null, null, null],
      [null, null, null, null, null, null],
      ["same", null, "second-wins", null, null, null],
    ],
  },
};

/** The solution of {@link PUZZLE}: 0 is rock, 1 is paper, 2 is scissors. */
export const SOLUTION: Grid = [
  [2, 2, 1, 1, 0, 0],
  [0, 1, 1, 2, 2, 0],
  [0, 0, 2, 2, 1, 1],
  [2, 1, 0, 1, 0, 2],
  [1, 0, 2, 0, 1, 2],
  [1, 2, 0, 0, 2, 1],
];
