// The browser's Skyscrapers engine: generation, solving and hints run in the
// generator WebAssembly that scripts/build-engine-wasm.sh builds, in the page or
// in a web worker.

import init, {
  generate_puzzle,
  next_hint,
  solve_puzzle,
} from "skyscrapers-generator";
import {
  wasmEngine,
  type Difficulty,
  type PuzzleResult,
} from "../../players/skyscrapers";
import { loadOnce } from "./load";
import type { Served } from "./skyscrapers.worker";
import { callWorker } from "./worker";

const ensureInit = loadOnce(() => init());

/**
 * The solution of a puzzle that came without one, such as a daily puzzle from
 * the API, in the shape the generator returns it. Resolves to null when the
 * puzzle has no solution or more than one.
 */
export async function solveSkyscrapers(
  puzzle: PuzzleResult["puzzle"],
): Promise<PuzzleResult["solution"] | null> {
  await ensureInit();
  return (solve_puzzle(puzzle) as PuzzleResult["solution"] | null) ?? null;
}

/** The engine in the page, for the hints of daily puzzles. */
export const skyscrapersEngine = wasmEngine(async () => {
  await ensureInit();
  return { generate_puzzle, next_hint };
});

const call = callWorker<Served>(
  () =>
    new Worker(new URL("./skyscrapers.worker.ts", import.meta.url), {
      type: "module",
    }),
);

/** The engine in a web worker, for free play, whose puzzles can take it long. */
export const skyscrapersFreePlayEngine = wasmEngine(async () => ({
  generate_puzzle: (n, seed, difficulty, signal) =>
    call("generate_puzzle", [n, seed, difficulty], signal),
  next_hint: (...args) => call("next_hint", args),
}));

/** Makes a puzzle in that worker, in the shape in which free play stores it. */
export async function makeSkyscrapers(
  n: number,
  seed: bigint,
  difficulty?: Difficulty,
  signal?: AbortSignal,
): Promise<PuzzleResult> {
  const made = await call("generate_puzzle", [n, seed, difficulty], signal);
  return made as PuzzleResult;
}

/** `solveSkyscrapers` in that worker, for the stored puzzles of free play. */
export async function solveFreeSkyscrapers(
  puzzle: PuzzleResult["puzzle"],
): Promise<PuzzleResult["solution"] | null> {
  const solution = await call("solve_puzzle", [puzzle]);
  return (solution as PuzzleResult["solution"] | null) ?? null;
}
