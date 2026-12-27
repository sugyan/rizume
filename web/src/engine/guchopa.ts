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

const engine = wasmEngine(async () => {
  await ensureInit();
  return { generate, hint, info };
});

/**
 * What the engine offers to free play, without its game of three hands, which
 * the site leaves out for now (docs/design.md, 3.3).
 */
async function offered(): Promise<EngineInfo> {
  const { games, ...rest } = await engine.info();
  return { ...rest, games: games.filter(({ rules }) => rules.hands === 2) };
}

/** In-process guchopa engine backed by the bundled WebAssembly module. */
export const guchopaEngine: Engine = { ...engine, info: offered };
