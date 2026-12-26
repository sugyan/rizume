import { useMemo } from "react";
import {
  convertPuzzleResult,
  PuzzleGrid,
  type PuzzleResult,
} from "skyscrapers-player";
import DailyReplay, {
  type ReplayBoardProps,
  type ReplayPageProps,
} from "../DailyReplay";
import { solvePuzzle } from "../engine/skyscrapers";
import {
  playBackSkyscrapers,
  type SkyscrapersView,
} from "../replay/skyscrapers";

/** A replay of a daily Skyscrapers puzzle. */
export default function SkyscrapersReplay(props: ReplayPageProps) {
  return (
    <DailyReplay
      {...props}
      genre="skyscrapers"
      solve={solvePuzzle}
      playBack={playBackSkyscrapers}
      Board={Board}
    />
  );
}

function Board({
  puzzle,
  solution,
  view: { board, selectedCell, errors, solved },
  label,
}: ReplayBoardProps<
  PuzzleResult["puzzle"],
  PuzzleResult["solution"],
  SkyscrapersView
>) {
  const game = useMemo(
    () => convertPuzzleResult({ puzzle, solution }),
    [puzzle, solution],
  );
  return (
    <div role="img" aria-label={label}>
      <PuzzleGrid
        puzzle={game.puzzle}
        board={board}
        selectedCell={selectedCell}
        errors={errors}
        completed={solved}
        celebrate={false}
      />
    </div>
  );
}
