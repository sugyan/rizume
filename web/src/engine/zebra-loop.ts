// The browser's Zebra Loop engine: generation, solving and hints run
// in-process in the WebAssembly that scripts/build-engine-wasm.sh builds.

import init, {
  generate_puzzle,
  next_hint,
  solve_puzzle,
} from "zebra-loop-wasm";
import {
  wasmEngine,
  type Puzzle,
  type Solution,
} from "../../players/zebra-loop";
import { loadOnce } from "./load";

const ensureInit = loadOnce(() => init());

/**
 * The solution of a puzzle that came without one, such as a daily puzzle from
 * the API, in the shape the generator returns it. Resolves to null when the
 * puzzle has no solution or more than one, or takes too long to solve.
 */
export async function solveZebraLoop(puzzle: Puzzle): Promise<Solution | null> {
  await ensureInit();
  const { solution } = JSON.parse(solve_puzzle(JSON.stringify(puzzle))) as {
    solution?: Solution;
  };
  return solution ?? null;
}

/** In-process Zebra Loop engine backed by the bundled WebAssembly module. */
export const zebraLoopEngine = wasmEngine(async () => {
  await ensureInit();
  return { generate_puzzle, next_hint };
});
