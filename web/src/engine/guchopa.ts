// The browser's guchopa engine: generation, solving and hints run in-process
// in the WebAssembly that scripts/build-engine-wasm.sh builds.

import init, { generate, hint, info, solve } from "guchopa-wasm";
import {
  wasmEngine,
  type Engine,
  type EngineInfo,
  type Hand,
  type Puzzle,
} from "../../players/guchopa";
import { GUCHOPA_RULES, type GuchopaGenre } from "../guchopa";
import { loadOnce } from "./load";

const ensureInit = loadOnce(() => init());

/**
 * The solution of a puzzle that came without one, such as a daily puzzle from
 * the API, in the shape the generator returns it. Rejects when the puzzle
 * doesn't have exactly one solution.
 */
export async function solveGuchopa(puzzle: Puzzle): Promise<Hand[][]> {
  await ensureInit();
  return solve({ puzzle }) as Hand[][];
}

/**
 * The in-process guchopa engine backed by the bundled WebAssembly module, for
 * both games.
 */
export const guchopaEngine = wasmEngine(async () => {
  await ensureInit();
  return { generate, hint, info };
});

/** What the engine offers to the free play of a genre: puzzles of its game. */
async function offered(genre: GuchopaGenre): Promise<EngineInfo> {
  const { games, ...rest } = await guchopaEngine.info();
  const { hands } = GUCHOPA_RULES[genre];
  return { ...rest, games: games.filter(({ rules }) => rules.hands === hands) };
}

/** The engine as each genre's free play has it. */
export const guchopaEngines: Record<GuchopaGenre, Engine> = {
  "guchopa-2": { ...guchopaEngine, info: () => offered("guchopa-2") },
  "guchopa-3": { ...guchopaEngine, info: () => offered("guchopa-3") },
};
