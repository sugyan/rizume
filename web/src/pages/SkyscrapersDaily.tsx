import { useMemo } from "react";
import {
  convertPuzzleResult,
  Player,
  type GameAction,
  type PuzzleResult,
} from "../../players/skyscrapers";
import DailyPlay, { type DailyBoardProps } from "../DailyPlay";
import { skyscrapersEngine, solveSkyscrapers } from "../engine/skyscrapers";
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
      solve={solveSkyscrapers}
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
  const game = useMemo(
    () => convertPuzzleResult({ puzzle, solution, difficulty }),
    [puzzle, solution, difficulty],
  );
  return (
    <Player
      puzzle={game.puzzle}
      solution={game.solution}
      engine={skyscrapersEngine}
      difficulty={game.difficulty}
      {...usePlayerText("skyscrapers")}
      celebrate={false}
      {...handlers}
    />
  );
}
