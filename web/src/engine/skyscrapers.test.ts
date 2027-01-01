import init, {
  generate_puzzle,
  next_hint,
  solve_puzzle,
} from "skyscrapers-generator";
import wasm from "skyscrapers-generator/skyscrapers_generator_bg.wasm?url&inline";
import { beforeAll, describe, expect, it } from "vitest";
import {
  convertPuzzleResult,
  createInitialState,
  defaultMessages,
  gameReducer,
  type PuzzleResult,
} from "../../players/skyscrapers";
import {
  makeSkyscrapers,
  skyscrapersEngine,
  skyscrapersFreePlayEngine,
  solveFreeSkyscrapers,
  solveSkyscrapers,
} from "./skyscrapers";
import { stubWorkers } from "./testing";

// Node can't fetch the module by its URL, as a page does.
beforeAll(() => init({ module_or_path: wasm }));

// The engine comes from another repository than the player. This notices when a
// new one returns something that the player doesn't know.
describe.each(["easy", "medium", "hard", "expert"] as const)(
  "with an %s puzzle of the engine",
  (difficulty) => {
    const generate = () => generate_puzzle(5, 1n, difficulty) as PuzzleResult;

    it("finds the solution from the puzzle alone", async () => {
      const { puzzle, solution } = generate();
      expect(await solveSkyscrapers(puzzle)).toEqual(solution);
    });

    it("gives hints that lead the player to the end", async () => {
      const { puzzle, solution } = convertPuzzleResult(generate());
      let game = createInitialState(puzzle, solution);
      while (!game.completed) {
        // What Hint does, and then Apply.
        game = gameReducer(game, { type: "FILL_ALL_CANDIDATES" });
        const hint = await skyscrapersEngine.requestHint(puzzle, game.board);
        if (hint === null) throw new Error("no hint for an unfinished board");
        const { technique, reason, actions } = hint.step;
        expect(defaultMessages.hint.techniques).toHaveProperty(technique);
        expect(defaultMessages.hint.reasons).toHaveProperty(reason.kind);
        game = gameReducer(game, { type: "APPLY_HINT", actions });
      }
    });
  },
);

it("makes the same puzzles and hints in a worker, for free play", async () => {
  stubWorkers(init, { generate_puzzle, next_hint, solve_puzzle });
  const [game, inWorker] = await Promise.all(
    [skyscrapersEngine, skyscrapersFreePlayEngine].map(async (engine) => {
      const made = await engine.generatePuzzle(5, 1n, "hard");
      const { puzzle } = made;
      return { made, hint: await engine.requestHint(puzzle, puzzle.board) };
    }),
  );
  expect(inWorker).toEqual(game);

  const { puzzle, solution, difficulty } = await makeSkyscrapers(5, 1n, "hard");
  expect(convertPuzzleResult({ puzzle, solution, difficulty })).toEqual(
    game.made,
  );
  expect(await solveFreeSkyscrapers(puzzle)).toEqual(solution);
});
