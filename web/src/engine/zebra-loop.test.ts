import init, { next_hint } from "zebra-loop-wasm";
import wasm from "zebra-loop-wasm/zebra_loop_wasm_bg.wasm?url&inline";
import { beforeAll, describe, expect, it } from "vitest";
import {
  boardOf,
  createInitialState,
  DIFFICULTIES,
  gameReducer,
  LADDER,
} from "../../players/zebra-loop";
import { WIRE_HINTS } from "../../players/zebra-loop/engine/wire";
import { isHint } from "../../players/zebra-loop/hints/check";
import { solveZebraLoop, zebraLoopEngine } from "./zebra-loop";

// Node can't fetch the module by its URL, as a page does.
beforeAll(() => init({ module_or_path: wasm }));

// The engine comes from another repository than the player. This notices when a
// new one returns something that the player doesn't know.
describe("the golden file of the player's tests", () => {
  it.each(WIRE_HINTS)(
    "has what the engine returns (%#)",
    ({ arguments: { puzzle, solution, board }, hint }) => {
      const answer = next_hint(
        JSON.stringify(puzzle),
        JSON.stringify(solution),
        JSON.stringify(board),
      );
      expect(JSON.parse(answer)).toEqual(hint);
    },
  );
});

describe.each(DIFFICULTIES)("with a puzzle of the engine, %s", (difficulty) => {
  const generate = () => zebraLoopEngine.generatePuzzle(8, 1n, difficulty);

  it("finds the solution from the puzzle alone", async () => {
    const { puzzle, solution } = await generate();
    expect(await solveZebraLoop(puzzle)).toEqual(solution);
  });

  it("gives hints that lead the player to the end, none harder than the puzzle", async () => {
    const { puzzle, solution } = await generate();
    const used = new Set<string>();
    let game = createInitialState(puzzle, solution);
    while (!game.completed) {
      const board = boardOf(game.marks);
      const hint = await zebraLoopEngine.requestHint(puzzle, solution, board);
      if (!isHint(hint, puzzle, solution, board) || hint.kind !== "step") {
        throw new Error(`the player can't show ${JSON.stringify(hint)}`);
      }
      used.add(hint.technique);
      game = gameReducer(game, {
        type: "APPLY_HINT",
        marks: hint.marks.map(([side, mark]) => ({ side, mark })),
      });
    }
    const hardest = LADDER.findLast(({ technique }) => used.has(technique));
    expect(hardest?.difficulty).toBe(difficulty);
  });
});
