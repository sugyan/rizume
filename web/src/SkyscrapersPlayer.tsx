import { useMemo } from "react";
import {
  convertPuzzleResult,
  Player,
  type GameAction,
  type PlayerProps,
  type PuzzleResult,
} from "../players/skyscrapers";
import { usePlayerText } from "./i18n/language";
import type { BoardProps } from "./TimedPlay";

/** Skyscrapers' player, for a puzzle in the shape it is stored in. */
export default function SkyscrapersPlayer({
  puzzle,
  solution,
  difficulty,
  ...props
}: BoardProps<PuzzleResult["puzzle"], PuzzleResult["solution"], GameAction> &
  Pick<PlayerProps, "engine" | "autoCandidates" | "onAutoCandidatesChange">) {
  const game = useMemo(
    () => convertPuzzleResult({ puzzle, solution, difficulty }),
    [puzzle, solution, difficulty],
  );
  return (
    <Player
      puzzle={game.puzzle}
      solution={game.solution}
      difficulty={game.difficulty}
      {...usePlayerText("skyscrapers")}
      celebrate={false}
      {...props}
    />
  );
}
