// The browser's guchopa engine: generation and hints run in-process in the
// WebAssembly that scripts/build-engine-wasm.sh builds. guchopa-player ships
// the engine interface but no implementation, as skyscrapers-player does.

import {
  randomSeed,
  toEngineError,
  type Engine,
  type EngineInfo,
  type GenerateResult,
  type Hint,
} from "guchopa-player";
import init, { generate, hint, info } from "guchopa-wasm";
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

/** In-process guchopa engine backed by the bundled WebAssembly module. */
export const guchopaEngine: Engine = {
  info: () => call<EngineInfo>(info),
  generate: (request) => call<GenerateResult>(() => generate(request)),
  hint: (puzzle, board) => call<Hint>(() => hint({ puzzle, board })),
  randomSeed,
};
