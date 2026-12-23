// The browser's Zebra Loop engine: generation and hints run in-process in the
// WebAssembly that scripts/build-engine-wasm.sh builds. It takes and returns
// JSON text. zebra-loop-player ships the engine interface but no
// implementation, as skyscrapers-player does.

import type { GenerateResult, Hint, ZebraLoopEngine } from "zebra-loop-player";
import init, { generate_puzzle, next_hint } from "zebra-loop-wasm";
import { loadOnce } from "./load";

const ensureInit = loadOnce(() => init());

/** In-process Zebra Loop engine backed by the bundled WebAssembly module. */
export const zebraLoopEngine: ZebraLoopEngine = {
  async generatePuzzle(n, seed, difficulty) {
    await ensureInit();
    return JSON.parse(generate_puzzle(n, seed, difficulty)) as GenerateResult;
  },
  async requestHint(puzzle, solution, board) {
    await ensureInit();
    const hint = next_hint(
      JSON.stringify(puzzle),
      JSON.stringify(solution),
      JSON.stringify(board),
    );
    return JSON.parse(hint) as Hint;
  },
  randomSeed: () => crypto.getRandomValues(new BigUint64Array(1))[0],
};
