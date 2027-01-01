// The browser's Zebra Loop engine: generation, solving and hints run in the
// WebAssembly that scripts/build-engine-wasm.sh builds, in the page or in a web
// worker.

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
import { callWorker } from "./worker";
import type { Served } from "./zebra-loop.worker";

const ensureInit = loadOnce(() => init());

/**
 * The solution of a puzzle that came without one, such as a daily puzzle from
 * the API, in the shape the generator returns it. Resolves to null when the
 * puzzle has no solution or more than one, or takes too long to solve.
 */
export async function solveZebraLoop(puzzle: Puzzle): Promise<Solution | null> {
  await ensureInit();
  return solutionIn(solve_puzzle(JSON.stringify(puzzle)));
}

/** The solution in an answer of the solver, or null. */
function solutionIn(answer: string): Solution | null {
  return (JSON.parse(answer) as { solution?: Solution }).solution ?? null;
}

/** The engine in the page, for the hints of daily puzzles. */
export const zebraLoopEngine = wasmEngine(async () => {
  await ensureInit();
  return { generate_puzzle, next_hint };
});

const call = callWorker<Served>(
  () =>
    new Worker(new URL("./zebra-loop.worker.ts", import.meta.url), {
      type: "module",
    }),
);

/** The engine in a web worker, for free play, whose puzzles can take it long. */
export const zebraLoopFreePlayEngine = wasmEngine(async () => ({
  generate_puzzle: (n, seed, difficulty, signal) =>
    call("generate_puzzle", [n, seed, difficulty], signal),
  next_hint: (...args) => call("next_hint", args),
}));

/** `solveZebraLoop` in that worker, for the stored puzzles of free play. */
export async function solveFreeZebraLoop(
  puzzle: Puzzle,
): Promise<Solution | null> {
  return solutionIn(await call("solve_puzzle", [JSON.stringify(puzzle)]));
}
