// The whole app around an engine, and the player and its parts.
export { PuzzleApp } from "./components/PuzzleApp";
export type { PuzzleAppProps } from "./components/PuzzleApp";
export { Player } from "./components/Player";
export type {
  PlayerProps,
  RuleFeedback,
  SolveResult,
} from "./components/Player";
export { Board } from "./components/Board";
export type {
  BoardHandle,
  BoardHighlight,
  BoardProps,
  CellCandidates,
} from "./components/Board";
export { HintPanel } from "./components/HintPanel";
export type { HintPanelHandle, HintPanelProps } from "./components/HintPanel";
export { HowToPlay } from "./components/HowToPlay";
export type { HowToPlayProps } from "./components/HowToPlay";
export type { Theme } from "./components/root";

// How the hands look and what the user interface says.
export { handSymbols, letterSymbols } from "./symbols/index";
export type { HandSymbol, SymbolSet } from "./symbols/index";
export { defaultMessages } from "./messages";
export type {
  AppMessages,
  CellDescription,
  CellPair,
  HandCount,
  HandKey,
  HandWin,
  HintBar,
  HintCappedPair,
  HintExclusion,
  HintFlaw,
  HintLink,
  HintSign,
  HintWay,
  HintWays,
  HelpMessages,
  HintMessages,
  HintPlacement,
  Messages,
  PaletteMessages,
  SignRelation,
  ThreeHandHintMessages,
} from "./messages";

// Hints: a step of the engine as frames for staged disclosure.
export { hintFrames, stuckFrame } from "./hint/frames";
export type {
  HintCompletion,
  HintContext,
  HintFit,
  HintFrame,
  HintFrameKind,
  HintPiece,
  HintUnit,
  HintUnitWay,
} from "./hint/frame";

// The game state, for hosts that build their own player around the board and for
// those that replay a game from what `Player` reports through `onAction`.
export {
  createGame,
  CYCLE_MERGE_MS,
  entryRefusal,
  findMistakes,
  gameReducer,
  hasEntries,
  hasNotes,
  isGiven,
  MAX_HISTORY,
  revealTarget,
  sameBoard,
  toBoard,
} from "./state/reducer";
export type { EntryRefusal, GameOptions } from "./state/reducer";
export { handsOf, noteRefusal, shownNote, shownNotes } from "./state/notes";
export type { NoteRefusal } from "./state/notes";
export type {
  Assists,
  CycleRun,
  Direction,
  GameAction,
  GameState,
  Snapshot,
} from "./state/types";
export { handsInPlay, quota, violationMarks, violations } from "./state/rules";
export type { ViolationMarks } from "./state/rules";
export type { Grid } from "./state/geometry";

// The engine contract.
export type {
  Action,
  Blocked,
  Board as BoardState,
  CappedPair,
  Cell,
  Contradiction,
  Difficulty,
  Edge,
  Engine,
  EngineError,
  EngineErrorCode,
  EngineInfo,
  Excluded,
  Exclusion,
  GameInfo,
  GenerateOptions,
  GenerateRequest,
  GenerateResult,
  GenerateStats,
  Hand,
  Hint,
  Implication,
  Line,
  Puzzle,
  Reason,
  Rules,
  Sign,
  SizeInfo,
  Step,
  Style,
  StyleInfo,
  Technique,
  ThreeHandReason,
  ThreeHandTechnique,
  TwoHandTechnique,
  Unit,
  UnitState,
  Violation,
  Witness,
} from "./engine/types";
export { wasmEngine } from "./engine/wasm";
export type { GuchopaModule } from "./engine/wasm";
export type { EngineFailure } from "./engine/errors";
export {
  createEngineError,
  engineErrorCode,
  toEngineError,
} from "./engine/errors";
export { isSeed, parseSeed, randomSeed } from "./engine/seed";
