/**
 * Test support: canned puzzles and hint steps, an engine that serves them,
 * checks of hint steps, the split of a chain into its deductions, readers for
 * the text format of puzzles, and marks for the texts of a host. Nothing in
 * here is needed to play a puzzle.
 */
export {
  chainLength,
  deductionsOf,
  type Deduction,
} from "../engine/deductions";
export {
  createFixtureEngine,
  type FixtureEngineOptions,
} from "./fixture-engine";
export { allFixtures, fixtures, type Fixture } from "./fixtures";
export {
  markedMessages,
  markedSymbols,
  unmarkedTexts,
  type UnmarkedText,
} from "./marked";
export { parseGrid, parsePuzzle, parseSolution } from "./text";
export {
  allSampleSteps,
  samplePuzzle,
  sampleSteps,
  type SampleStep,
} from "./steps";
export { threeHandSampleSteps } from "./three-hand-samples";
export { verifyImplication, verifyStep } from "./verify-step";
