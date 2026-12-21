/**
 * The solved 4×4 Skyscrapers board that the top page draws. It is the board
 * of the player's How to Play, whose second row, 2 1 4 3, the top page also
 * draws from the side.
 */
export const EXAMPLE_BOARD: readonly (readonly number[])[] = [
  [4, 3, 2, 1],
  [2, 1, 4, 3],
  [1, 2, 3, 4],
  [3, 4, 1, 2],
];

/** The row of {@link EXAMPLE_BOARD} that the top page draws from the side. */
export const EXAMPLE_ROW = 1;

/**
 * How many buildings can be seen looking along `heights` from its start: each
 * one taller than every building before it.
 */
export function visibleCount(heights: readonly number[]): number {
  let tallest = 0;
  let count = 0;
  for (const height of heights) {
    if (height > tallest) {
      tallest = height;
      count += 1;
    }
  }
  return count;
}

/** Whether each building in `heights` can be seen from its start. */
export function visibility(heights: readonly number[]): boolean[] {
  let tallest = 0;
  return heights.map((height) => {
    const visible = height > tallest;
    tallest = Math.max(tallest, height);
    return visible;
  });
}

/** The clues of a solved board, on all four sides. */
export function cluesOf(board: readonly (readonly number[])[]): {
  top: number[];
  bottom: number[];
  left: number[];
  right: number[];
} {
  const columns = board[0].map((_, c) => board.map((row) => row[c]));
  return {
    top: columns.map(visibleCount),
    bottom: columns.map((column) => visibleCount([...column].reverse())),
    left: board.map(visibleCount),
    right: board.map((row) => visibleCount([...row].reverse())),
  };
}
