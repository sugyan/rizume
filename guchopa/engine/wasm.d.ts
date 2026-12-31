import type { Board, Engine, GenerateRequest, Puzzle } from "./types";
/** What {@link wasmEngine} calls of the WebAssembly `guchopa-wasm`. */
export interface GuchopaModule {
    info(): unknown;
    generate(request: GenerateRequest, signal?: AbortSignal): unknown;
    hint(request: {
        puzzle: Puzzle;
        board: Board;
    }): unknown;
}
/**
 * The engine that runs in the browser, in the WebAssembly `guchopa-wasm`.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once. The functions may answer with a
 * promise, as they do where they call a web worker.
 */
export declare function wasmEngine(load: () => Promise<GuchopaModule>): Engine;
