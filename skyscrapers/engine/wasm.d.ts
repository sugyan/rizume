import type { Difficulty, SkyscrapersEngine } from "./types";
/** What {@link wasmEngine} calls of the WebAssembly `skyscrapers-generator`. */
export interface SkyscrapersModule {
    generate_puzzle(n: number, seed: bigint, difficulty?: Difficulty): unknown;
    next_hint(puzzle: unknown, board: unknown, candidates: unknown): unknown;
}
/**
 * The engine that runs in the browser, in the WebAssembly
 * `skyscrapers-generator`.
 *
 * `load` resolves to the module once it can be called. It runs before every
 * call, so it should load the module only once.
 */
export declare function wasmEngine(load: () => Promise<SkyscrapersModule>): SkyscrapersEngine;
