// The browser's guchopa engine: generation, solving and hints run in the
// WebAssembly that scripts/build-engine-wasm.sh builds, in the page or in a web
// worker.

import init, { generate, hint, info, solve } from "guchopa-wasm";
import {
  wasmEngine,
  type Engine,
  type EngineInfo,
  type Hand,
  type Puzzle,
} from "../../players/guchopa";
import { GUCHOPA_RULES, type GuchopaGenre } from "../guchopa";
import type { Served } from "./guchopa.worker";
import { loadOnce } from "./load";
import { callWorker } from "./worker";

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

/** The engine in the page, for the hints of both games' daily puzzles. */
export const guchopaEngine = wasmEngine(async () => {
  await ensureInit();
  return { generate, hint, info };
});

const call = callWorker<Served>(
  () =>
    new Worker(new URL("./guchopa.worker.ts", import.meta.url), {
      type: "module",
    }),
);

/** The engine in a web worker, for free play, whose puzzles can take it long. */
export const guchopaFreePlayEngine = wasmEngine(async () => ({
  info: () => call("info", []),
  generate: (request, signal) => call("generate", [request], signal),
  hint: (request) => call("hint", [request]),
}));

/** `solveGuchopa` in that worker, for the stored puzzles of free play. */
export async function solveFreeGuchopa(puzzle: Puzzle): Promise<Hand[][]> {
  return (await call("solve", [{ puzzle }])) as Hand[][];
}

/** What the engine offers to the free play of a genre: puzzles of its game. */
async function offered(genre: GuchopaGenre): Promise<EngineInfo> {
  const { games, ...rest } = await guchopaFreePlayEngine.info();
  const { hands } = GUCHOPA_RULES[genre];
  return { ...rest, games: games.filter(({ rules }) => rules.hands === hands) };
}

/** The engine as each genre's free play has it. */
export const guchopaEngines: Record<GuchopaGenre, Engine> = {
  "guchopa-2": { ...guchopaFreePlayEngine, info: () => offered("guchopa-2") },
  "guchopa-3": { ...guchopaFreePlayEngine, info: () => offered("guchopa-3") },
};
