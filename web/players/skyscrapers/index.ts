// Player component (the main embeddable UI surface).
export { Player } from "./components/Player";
export type { PlayerProps } from "./components/Player";

// Ready-made single-puzzle app: generation form + `<Player>` + How to play.
// Hosts that want the whole demo experience mount this and inject an engine;
// hosts that only want the board mount `<Player>` directly. Platform-specific
// concerns (the web app's URL query string) stay outside via callbacks.
export { PuzzleApp } from "./components/PuzzleApp";
export type { PuzzleAppProps, PuzzleRequest } from "./components/PuzzleApp";
export { HowToPlayModal } from "./components/HowToPlayModal";
export type { HowToPlayModalProps } from "./components/HowToPlayModal";

// Every text of the components above, in English, and the shape of the
// `messages` that a host can pass to them instead.
export { defaultMessages } from "./messages/default-messages";
export type { Messages } from "./messages/default-messages";

// The board on its own, for a host that shows a game without playing it, such
// as a replay (see `gameReducer` below).
export { PuzzleGrid } from "./components/PuzzleGrid";
export type { PuzzleGridProps } from "./components/PuzzleGrid";

// Engine interface + shared engine types, and the engine around the
// WebAssembly of sugyan/skyscrapers, which the host loads.
export type {
  SkyscrapersEngine,
  GenerateOptions,
  GenerateResult,
  HintResult,
  HintStep,
  HintAction,
  HintReason,
  Technique,
  Line,
  CluePosition,
  Difficulty,
} from "./engine/types";
export {
  DIFFICULTIES,
  normalizeDifficultyParam,
  PUZZLE_SIZES,
} from "./engine/types";
export { parseSeed } from "../shared/seed";
export { wasmEngine } from "./engine/wasm";
export type { SkyscrapersModule } from "./engine/wasm";

// Helpers for engines that wrap the Rust solver, and for hosts that get a
// puzzle in its JSON shape.
export type { PuzzleResult } from "./engine/puzzle-result";
export { convertPuzzleResult } from "./engine/puzzle-result";
export { computeRowColValues } from "./utils/board";

// What the cells of a game show, which are not its memo marks while automatic
// candidates are on. It is what `<PuzzleGrid>` takes as `board`.
export { shownBoard } from "./utils/candidates";

// Domain types consumers may need for constructing or inspecting puzzles.
export type {
  Puzzle,
  BoardCell,
  ClueValue,
  GameAction,
  GameState,
  HistorySnapshot,
  InputMode,
} from "./state/types";

// The game's reducer, for replaying a play that `<Player>` reported through
// `onAction`: reducing its actions, in order, from
// `createInitialState(puzzle, solution)` rebuilds the game.
export { createInitialState, gameReducer } from "./state/reducer";
export type { GameOptions } from "./state/reducer";

// A puzzle as a string of digits, and back.
export { decodePuzzle, encodePuzzle } from "./utils/encoding";
