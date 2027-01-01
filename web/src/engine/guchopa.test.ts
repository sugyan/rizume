import init, { generate, hint, info, solve } from "guchopa-wasm";
import wasm from "guchopa-wasm/guchopa_wasm_bg.wasm?url&inline";
import { describe, expect, it } from "vitest";
import {
  createGame,
  defaultMessages,
  gameReducer,
  handSymbols,
  hintFrames,
  toBoard,
  type EngineInfo,
  type Hand,
  type Puzzle,
  type Rules,
  type Step,
} from "../../players/guchopa";
import { PRESETS, settle } from "../../players/guchopa/app/options";
import {
  allFixtures,
  createFixtureEngine,
  sampleSteps,
  threeHandSampleSteps,
  verifyStep,
} from "../../players/guchopa/testing";
import { GUCHOPA_RULES } from "../guchopa";
import { guchopaEngines, solveFreeGuchopa, solveGuchopa } from "./guchopa";
import { stubWorkers } from "./testing";

// Node can't fetch the module by its URL, as a page does.
await init({ module_or_path: wasm });
stubWorkers(init, { generate, hint, info, solve });

// The engine comes from another repository than the player. This notices when a
// new one returns something that the player doesn't know.
const { games, techniques } = info() as EngineInfo;

/** The site's engine for one of the two games. */
function engineOf({ hands }: Rules) {
  return guchopaEngines[hands === 3 ? "guchopa-3" : "guchopa-2"];
}

/** The steps that the hints lead through, from the givens to the solution. */
async function stepsOf(puzzle: Puzzle, solution: Hand[][]): Promise<Step[]> {
  const steps: Step[] = [];
  let game = createGame(puzzle, solution);
  while (game.status !== "solved") {
    const board = toBoard(game);
    const answer = await engineOf(puzzle.rules).hint(puzzle, board);
    if (answer.kind !== "step") {
      throw new Error(
        `no step on an unfinished board: ${JSON.stringify(answer)}`,
      );
    }
    const { step } = answer;
    // The player's own reader accepts the reason,
    verifyStep(puzzle, game.cells, step, board.notes);
    // and the hint panel can tell it, and ends with what the step does.
    const frames = hintFrames(step, {
      puzzle,
      cells: game.cells,
      symbols: handSymbols,
      messages: defaultMessages,
    });
    expect(frames.at(-1)?.highlight.ghosts).toEqual(step.actions);
    game = gameReducer(game, { type: "applyHint", actions: step.actions });
    steps.push(step);
  }
  return steps;
}

/** The difficulty of the hardest of these steps. */
function hardest({ rules }: Puzzle, steps: readonly Step[]) {
  const game = games.find(({ rules: { hands } }) => hands === rules.hands);
  const used = new Set(steps.map(({ technique }) => technique));
  return (game?.techniques ?? techniques).findLast(({ technique }) =>
    used.has(technique),
  )?.difficulty;
}

const offers = games.flatMap(({ rules, sizes }) =>
  sizes.flatMap(({ size, styles }) =>
    styles.flatMap(({ style, difficulties }) =>
      difficulties.map((difficulty) => ({ rules, size, style, difficulty })),
    ),
  ),
);

describe.each(["guchopa-2", "guchopa-3"] as const)(
  "the free play of %s",
  (genre) => {
    it("has the puzzles of its own game, and no others", async () => {
      const { games } = await guchopaEngines[genre].info();
      expect(games.map(({ rules }) => rules)).toEqual([GUCHOPA_RULES[genre]]);
    });

    it("has every puzzle that its form recommends", async () => {
      const form = settle(await guchopaEngines[genre].info(), {});
      expect(form?.options.presets).toEqual(
        PRESETS[GUCHOPA_RULES[genre].hands],
      );
    });
  },
);

describe.each(offers)(
  "with a puzzle of the engine, $rules.hands hands, $size cells, $style, $difficulty",
  (request) => {
    const generate = () =>
      engineOf(request.rules).generate({ ...request, seed: "1" });

    it("finds the solution from the puzzle alone", async () => {
      const { puzzle, solution } = await generate();
      expect(await solveGuchopa(puzzle)).toEqual(solution);
      expect(await solveFreeGuchopa(puzzle)).toEqual(solution);
    });

    it("gives hints that lead the player to the end, none harder than the puzzle", async () => {
      const { puzzle, solution, difficulty } = await generate();
      expect(hardest(puzzle, await stepsOf(puzzle, solution))).toBe(difficulty);
    });
  },
);

describe("what the player's tests take for the engine's", () => {
  it("has the techniques of the engine, and every puzzle of three hands that it offers", async () => {
    const canned = await createFixtureEngine().info();
    expect(canned.techniques).toEqual(techniques);
    const three = ({ games }: EngineInfo) =>
      games.filter(({ rules }) => rules.hands === 3);
    expect(three(canned)).toEqual(
      games.filter(({ rules }) => rules.hands === 3),
    );
  });

  it.each(allFixtures)(
    "$name has the solution, the steps and the difficulty of the engine",
    async ({ puzzle, solution, difficulty, steps }) => {
      expect(await solveGuchopa(puzzle)).toEqual(solution);
      const hints = await stepsOf(puzzle, solution);
      if (steps) expect(hints).toEqual(steps);
      if (difficulty) expect(hardest(puzzle, hints)).toBe(difficulty);
    },
  );

  // The other steps of two hands are made by hand (players/guchopa/testing).
  it.each([
    sampleSteps.groupCountCapBetween,
    sampleSteps.rectangleCounts,
    sampleSteps.rectangleSigns,
    sampleSteps.rectangleEqualPair,
    sampleSteps.rectangleLists,
    sampleSteps.rectangleOneChange,
    sampleSteps.whatIfNoRoom,
    sampleSteps.whatIfLong,
    ...Object.values(threeHandSampleSteps),
  ])("$name is a hint of the engine", ({ fixture, cells, notes, step }) => {
    const board = notes ? { cells, notes } : { cells };
    expect(hint({ puzzle: fixture.puzzle, board })).toEqual({
      kind: "step",
      step,
    });
  });
});
