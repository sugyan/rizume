import { useMemo } from "react";
import { convertPuzzleResult, type PuzzleResult } from "skyscrapers-player";
// The board on its own, which the player's pinned build doesn't export yet
// (sugyan/skyscrapers#96).
import { PuzzleGrid } from "../../node_modules/skyscrapers-player/src/components/PuzzleGrid";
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
    <div role="img" aria-label={label} className="pointer-events-none">
      <PuzzleGrid
        puzzle={game.puzzle}
        board={board}
        selectedCell={selectedCell}
        highlightValue={null}
        errors={errors}
        completed={solved}
        hint={null}
        onCellClick={() => {}}
        celebrate={false}
      />
    </div>
  );
}
