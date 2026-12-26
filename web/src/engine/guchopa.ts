// The browser's guchopa engine: generation, solving and hints run in-process
// in the WebAssembly that scripts/build-engine-wasm.sh builds. guchopa-player
// ships the engine interface but no implementation, as skyscrapers-player does.

import {
  randomSeed,
  toEngineError,
  type Engine,
  type EngineInfo,
  type GenerateResult,
  type Hand,
  type Hint,
  type Puzzle,
} from "guchopa-player";
import init, { generate, hint, info, solve } from "guchopa-wasm";
import { loadOnce } from "./load";

const ensureInit = loadOnce(() => init());

/** Calls the WebAssembly with `run`, and rejects with the errors of `Engine`. */
async function call<T>(run: () => unknown): Promise<T> {
  try {
    await ensureInit();
    return run() as T;
  } catch (error) {
    throw toEngineError(error);
  }
}

/**
 * The solution of a puzzle that came without one, such as a daily puzzle from
 * the API, in the shape the generator returns it. Rejects when the puzzle
 * doesn't have exactly one solution.
 */
export function solveGuchopa(puzzle: Puzzle): Promise<Hand[][]> {
  return call<Hand[][]>(() => solve({ puzzle }));
}

/**
 * What the engine offers to free play, without its game of three hands, which
 * the site leaves out for now (docs/design.md, 3.3).
 */
async function offered(): Promise<EngineInfo> {
  const { games, ...rest } = await call<EngineInfo>(info);
  return { ...rest, games: games.filter(({ rules }) => rules.hands === 2) };
}

/** In-process guchopa engine backed by the bundled WebAssembly module. */
export const guchopaEngine: Engine = {
  info: offered,
  generate: (request) => call<GenerateResult>(() => generate(request)),
  hint: (puzzle, board) => call<Hint>(() => hint({ puzzle, board })),
  randomSeed,
};
