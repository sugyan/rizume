import { expect, it, vi } from "vitest";
import { convertPuzzleResult, type PuzzleResult } from "./puzzle-result";
import { wasmEngine } from "./wasm";

const MADE: PuzzleResult = {
  puzzle: {
    board: {
      n: 2,
      cells: [
        [1, null],
        [null, null],
      ],
    },
    clues: {
      n: 2,
      top: [null, null],
      bottom: [null, null],
      left: [null, null],
      right: [null, null],
    },
  },
  solution: {
    n: 2,
    cells: [
      [1, 2],
      [2, 1],
    ],
  },
  difficulty: "easy",
};

it("waits for a module that answers later, and tells it when nobody waits", async () => {
  const hint = { step: {}, candidates: [] };
  const generate_puzzle = vi.fn(() => Promise.resolve(MADE));
  const engine = wasmEngine(async () => ({
    generate_puzzle,
    next_hint: () => Promise.resolve(hint),
  }));
  const { signal } = new AbortController();
  const { puzzle, ...rest } = await engine.generatePuzzle(2, 7n, "easy", {
    signal,
  });
  expect({ puzzle, ...rest }).toEqual(convertPuzzleResult(MADE));
  expect(generate_puzzle.mock.calls).toEqual([[2, 7n, "easy", signal]]);
  expect(await engine.requestHint(puzzle, puzzle.board)).toBe(hint);
});
