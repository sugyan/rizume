import type { BoardCell, Puzzle } from "../state/types";

/**
 * How many buildings are visible looking along `heights` from its first
 * entry: each one taller than every building before it.
 */
export function countVisible(heights: readonly number[]): number {
  let tallest = 0;
  let count = 0;
  for (const height of heights) {
    if (height > tallest) {
      tallest = height;
      count++;
    }
  }
  return count;
}

/**
 * Every clue of a solved grid: how many buildings are visible looking into
 * each column from the top and from the bottom, and into each row from the
 * left and from the right. Counted as `Clues::from_solution` in
 * skyscrapers-core counts them.
 */
export function cluesFromSolution(
  solution: readonly (readonly number[])[],
): Record<"top" | "bottom" | "left" | "right", number[]> {
  const rows = solution;
  // The grid is square, so there are as many columns as rows.
  const cols = rows.map((_, c) => rows.map((row) => row[c]));
  const reversed = (line: readonly number[]) => [...line].reverse();
  return {
    top: cols.map((col) => countVisible(col)),
    bottom: cols.map((col) => countVisible(reversed(col))),
    left: rows.map((row) => countVisible(row)),
    right: rows.map((row) => countVisible(reversed(row))),
  };
}

type Side = keyof Puzzle["clues"];

/**
 * Which clues a board breaks. A clue is compared once its row or column holds
 * every number. One that is full but holds a number twice breaks the other
 * rule, and `validateBoard` marks it for that.
 */
export function brokenClues(
  { clues }: Puzzle,
  board: readonly (readonly BoardCell[])[],
): Record<Side, boolean[]> {
  const rows = board.map((row) => row.map((cell) => cell.value ?? 0));
  const cols = rows.map((_, c) => rows.map((row) => row[c]));
  const visible = cluesFromSolution(rows);
  const broken = (side: Side, lines: number[][]) =>
    lines.map(
      (line, i) =>
        clues[side][i] !== null &&
        clues[side][i] !== visible[side][i] &&
        !line.includes(0) &&
        new Set(line).size === line.length,
    );
  return {
    top: broken("top", cols),
    bottom: broken("bottom", cols),
    left: broken("left", rows),
    right: broken("right", rows),
  };
}
