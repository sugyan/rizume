import { useMemo } from "react";
import {
  convertPuzzleResult,
  Player,
  type GameAction,
  type PuzzleResult,
} from "skyscrapers-player";
import DailyPlay, { type DailyBoardProps } from "../DailyPlay";
import { solvePuzzle, WasmEngine } from "../engine/skyscrapers";
import { usePlayerText } from "../i18n/language";
import { skyscrapersCodes } from "../replay/skyscrapers";
import SkyscrapersHowToPlay from "../SkyscrapersHowToPlay";

/** One daily Skyscrapers puzzle, at /skyscrapers/{date}/{tier}. */
export default function SkyscrapersDaily(props: {
  date: string;
  tier: string;
}) {
  return (
    <DailyPlay
      {...props}
      genre="skyscrapers"
      solve={solvePuzzle}
      codes={skyscrapersCodes}
      Board={Board}
      HowToPlay={SkyscrapersHowToPlay}
    />
  );
}

function Board({
  puzzle,
  solution,
  difficulty,
  ...handlers
}: DailyBoardProps<
  PuzzleResult["puzzle"],
  PuzzleResult["solution"],
  GameAction
>) {
  // The engine only gives hints here: the puzzle comes from the API.
  const engine = useMemo(() => new WasmEngine(), []);
  const game = useMemo(
    () => convertPuzzleResult({ puzzle, solution, difficulty }),
    [puzzle, solution, difficulty],
  );
  return (
    <Player
      puzzle={game.puzzle}
      solution={game.solution}
      engine={engine}
      difficulty={game.difficulty}
      {...usePlayerText("skyscrapers")}
      celebrate={false}
      {...handlers}
    />
  );
}
