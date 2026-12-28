import type { Difficulty } from "../types";
import type { ZebraLoopEngine } from "./types";
/** What {@link wasmEngine} calls of the WebAssembly `zebra-loop-wasm`. */
export interface ZebraLoopModule {
    generate_puzzle(n: number, seed: bigint, difficulty?: Difficulty, signal?: AbortSignal): string | Promise<string>;
    next_hint(puzzle: string, solution: string, board: string): string | Promise<string>;
}
/**
 * The engine that runs in the browser, in the WebAssembly `zebra-loop-wasm`,
 * which takes and returns JSON text.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once. The functions may answer with a
 * promise, as they do where they call a web worker.
 */
export declare function wasmEngine(load: () => Promise<ZebraLoopModule>): ZebraLoopEngine;
