import { randomSeed } from "../../shared/seed";
import type { BoardCell, Puzzle } from "../state/types";
import { computeRowColValues } from "../utils/board";
import { convertPuzzleResult, type PuzzleResult } from "./puzzle-result";
import type { Difficulty, HintResult, SkyscrapersEngine } from "./types";

/** What {@link wasmEngine} calls of the WebAssembly `skyscrapers-generator`. */
export interface SkyscrapersModule {
  generate_puzzle(
    n: number,
    seed: bigint,
    difficulty?: Difficulty,
    signal?: AbortSignal,
  ): unknown;
  next_hint(puzzle: unknown, board: unknown, candidates: unknown): unknown;
}

/**
 * The engine that runs in the browser, in the WebAssembly
 * `skyscrapers-generator`.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once. The functions may answer with a
 * promise, as they do where they call a web worker.
 */
export function wasmEngine(
  load: () => Promise<SkyscrapersModule>,
): SkyscrapersEngine {
  return {
    async generatePuzzle(n, seed, difficulty, { signal } = {}) {
      const { generate_puzzle } = await load();
      const made = await generate_puzzle(n, seed, difficulty, signal);
      return convertPuzzleResult(made as PuzzleResult);
    },
    async requestHint(puzzle, board) {
      const { next_hint } = await load();
      const hint = await next_hint(
        rustPuzzle(puzzle),
        rustBoard(board, (cell) => cell.value),
        openCandidates(board),
      );
      return (hint as HintResult | null) ?? null;
    },
    randomSeed,
  };
}

/** The JSON shape of Rust's `Board`, with `value` of each cell. */
function rustBoard(
  board: BoardCell[][],
  value: (cell: BoardCell) => number | null,
) {
  return { n: board.length, cells: board.map((row) => row.map(value)) };
}

/** The JSON shape of Rust's `Puzzle`. */
function rustPuzzle({ n, board, clues }: Puzzle) {
  return {
    board: rustBoard(board, (cell) => (cell.given ? cell.value : null)),
    clues: { n, ...clues },
  };
}

/**
 * The memo marks of each cell, for the solver. Values that already stand in
 * the same row or column are left out: the player shows those marks grayed
 * out, so they count as eliminated, and without them the solver skips the
 * trivial steps that would only eliminate them. The marks on the board stay as
 * they are.
 */
function openCandidates(board: BoardCell[][]): number[][][] {
  const { rowVals, colVals } = computeRowColValues(board);
  return board.map((row, r) =>
    row.map((cell, c) =>
      [...cell.candidates]
        .filter((v) => !rowVals[r].has(v) && !colVals[c].has(v))
        .sort((a, b) => a - b),
    ),
  );
}
