import { toEngineError } from "./errors";
import { randomSeed } from "./seed";
import type {
  Board,
  Engine,
  EngineInfo,
  GenerateRequest,
  GenerateResult,
  Hint,
  Puzzle,
} from "./types";

/** What {@link wasmEngine} calls of the WebAssembly `guchopa-wasm`. */
export interface GuchopaModule {
  info(): unknown;
  generate(request: GenerateRequest, signal?: AbortSignal): unknown;
  hint(request: { puzzle: Puzzle; board: Board }): unknown;
}

/**
 * The engine that runs in the browser, in the WebAssembly `guchopa-wasm`.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once. The functions may answer with a
 * promise, as they do where they call a web worker.
 */
export function wasmEngine(load: () => Promise<GuchopaModule>): Engine {
  /** Calls the module with `run`, and rejects with the errors of `Engine`. */
  async function call<T>(run: (module: GuchopaModule) => unknown): Promise<T> {
    try {
      return (await run(await load())) as T;
    } catch (error) {
      throw toEngineError(error);
    }
  }

  return {
    info: () => call<EngineInfo>((module) => module.info()),
    generate: (request, { signal } = {}) =>
      call<GenerateResult>((module) => module.generate(request, signal)),
    hint: (puzzle, board) =>
      call<Hint>((module) => module.hint({ puzzle, board })),
    randomSeed,
  };
}
