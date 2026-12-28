import { randomSeed } from "../../shared/seed";
import type { Board, Difficulty, Puzzle, Solution } from "../types";
import type { Hint } from "./hint";
import type { GenerateResult, ZebraLoopEngine } from "./types";

/** What {@link wasmEngine} calls of the WebAssembly `zebra-loop-wasm`. */
export interface ZebraLoopModule {
  generate_puzzle(
    n: number,
    seed: bigint,
    difficulty?: Difficulty,
    signal?: AbortSignal,
  ): string | Promise<string>;
  next_hint(
    puzzle: string,
    solution: string,
    board: string,
  ): string | Promise<string>;
}

/**
 * The engine that runs in the browser, in the WebAssembly `zebra-loop-wasm`,
 * which takes and returns JSON text.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once. The functions may answer with a
 * promise, as they do where they call a web worker.
 */
export function wasmEngine(
  load: () => Promise<ZebraLoopModule>,
): ZebraLoopEngine {
  return {
    async generatePuzzle(n, seed, difficulty, { signal } = {}) {
      const { generate_puzzle } = await load();
      const made = await generate_puzzle(n, seed, difficulty, signal);
      return JSON.parse(made) as GenerateResult;
    },
    async requestHint(puzzle: Puzzle, solution: Solution, board: Board) {
      const { next_hint } = await load();
      const hint = await next_hint(
        JSON.stringify(puzzle),
        JSON.stringify(solution),
        JSON.stringify(board),
      );
      return JSON.parse(hint) as Hint;
    },
    randomSeed,
  };
}
