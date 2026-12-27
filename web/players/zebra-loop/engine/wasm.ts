import type { Board, Difficulty, Puzzle, Solution } from "../types";
import type { Hint } from "./hint";
import type { GenerateResult, ZebraLoopEngine } from "./types";

/** What {@link wasmEngine} calls of the WebAssembly `zebra-loop-wasm`. */
export interface ZebraLoopModule {
  generate_puzzle(n: number, seed: bigint, difficulty?: Difficulty): string;
  next_hint(puzzle: string, solution: string, board: string): string;
}

/**
 * The engine that runs in the browser, in the WebAssembly `zebra-loop-wasm`,
 * which takes and returns JSON text.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once.
 */
export function wasmEngine(
  load: () => Promise<ZebraLoopModule>,
): ZebraLoopEngine {
  return {
    async generatePuzzle(n, seed, difficulty) {
      const { generate_puzzle } = await load();
      return JSON.parse(generate_puzzle(n, seed, difficulty)) as GenerateResult;
    },
    async requestHint(puzzle: Puzzle, solution: Solution, board: Board) {
      const { next_hint } = await load();
      const hint = next_hint(
        JSON.stringify(puzzle),
        JSON.stringify(solution),
        JSON.stringify(board),
      );
      return JSON.parse(hint) as Hint;
    },
    randomSeed: () => crypto.getRandomValues(new BigUint64Array(1))[0],
  };
}
