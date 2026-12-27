// The browser's Skyscrapers engine: generation, solving and hints run
// in-process in the generator WebAssembly that scripts/build-engine-wasm.sh
// builds.

import init, {
  generate_puzzle,
  next_hint,
  solve_puzzle,
} from "skyscrapers-generator";
import { wasmEngine, type PuzzleResult } from "../../players/skyscrapers";
import { loadOnce } from "./load";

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

/** In-process Skyscrapers engine backed by the bundled WebAssembly module. */
export const skyscrapersEngine = wasmEngine(async () => {
  await ensureInit();
  return { generate_puzzle, next_hint };
});
