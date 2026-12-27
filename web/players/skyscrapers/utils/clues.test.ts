import { describe, it, expect } from "vitest";
import type { Puzzle } from "../state/types";
import { brokenClues, cluesFromSolution, countVisible } from "./clues";

describe("countVisible", () => {
  it("counts each building taller than every one before it", () => {
    expect(countVisible([2, 1, 4, 3])).toBe(2); // 2, then 4
    expect(countVisible([1, 2, 3, 4])).toBe(4); // all of them
    expect(countVisible([4, 3, 2, 1])).toBe(1); // only the first
    expect(countVisible([3, 4, 1, 2])).toBe(2); // 3, then 4
  });
});

describe("cluesFromSolution", () => {
  it("counts from each side as skyscrapers-core does", () => {
    // The grid of the `clues_from_solution` test in
    // skyscrapers-core/src/clues.rs, with the clues it expects. They differ
    // between opposite sides, and between rows and columns.
    const solution = [
      [2, 1, 4, 3],
      [3, 4, 1, 2],
      [4, 3, 2, 1],
      [1, 2, 3, 4],
    ];
    expect(cluesFromSolution(solution)).toEqual({
      top: [3, 2, 1, 2],
      bottom: [2, 3, 2, 1],
      left: [2, 2, 1, 4],
      right: [2, 2, 4, 1],
    });
  });
});

describe("brokenClues", () => {
  const solution = [
    [2, 1, 4, 3],
    [3, 4, 1, 2],
    [4, 3, 2, 1],
    [1, 2, 3, 4],
  ];
  const right = cluesFromSolution(solution);
  const off = (clues: number[]) => clues.map((clue) => clue + 1);
  const wrong = {
    top: off(right.top),
    bottom: off(right.bottom),
    left: off(right.left),
    right: off(right.right),
  };

  function broken(
    clues: Puzzle["clues"],
    values: readonly (readonly (number | null)[])[],
  ) {
    const board = values.map((row) =>
      row.map((value) => ({
        value,
        given: false,
        candidates: new Set<number>(),
      })),
    );
    return brokenClues({ n: 4, board, clues }, board);
  }
  const onEverySide = (broken: boolean[]) => ({
    top: broken,
    bottom: broken,
    left: broken,
    right: broken,
  });

  it("compares every clue with its row or column", () => {
    const none = [false, false, false, false];
    expect(broken(right, solution)).toEqual(onEverySide(none));
    const all = [true, true, true, true];
    expect(broken(wrong, solution)).toEqual(onEverySide(all));
  });

  it("leaves out a line with an empty cell or with a number twice", () => {
    const values: (number | null)[][] = solution.map((row) => [...row]);
    values[0][0] = null;
    // The second row and the second column have a 3 already.
    values[1][1] = 3;
    expect(broken(wrong, values)).toEqual(
      onEverySide([false, false, true, true]),
    );
  });

  it("has nothing to compare where there is no clue", () => {
    const clues = { ...wrong, left: [null, wrong.left[1], null, null] };
    expect(broken(clues, solution).left).toEqual([false, true, false, false]);
  });
});
