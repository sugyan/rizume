import {
  BoardView,
  boardOf,
  derive,
  type Puzzle,
  type Solution,
} from "../../players/zebra-loop";
import DailyReplay, {
  type ReplayBoardProps,
  type ReplayPageProps,
} from "../DailyReplay";
import { solveZebraLoop } from "../engine/zebra-loop";
import { playBackZebraLoop, type ZebraLoopView } from "../replay/zebra-loop";

/** A replay of a daily Zebra Loop puzzle. */
export default function ZebraLoopReplay(props: ReplayPageProps) {
  return (
    <DailyReplay
      {...props}
      genre="zebra-loop"
      solve={solveZebraLoop}
      playBack={playBackZebraLoop}
      Board={Board}
    />
  );
}

function Board({
  puzzle,
  solution,
  view: { board: marks, wrong, solved },
  label,
}: ReplayBoardProps<Puzzle, Solution, ZebraLoopView>) {
  return (
    <div className="w-full max-w-md">
      <BoardView
        puzzle={puzzle}
        board={boardOf(marks)}
        loop={solved ? solution : undefined}
        // The player starts with the automatic crosses on. The log doesn't say
        // whether they were switched off.
        derived={derive(puzzle, marks, { autoCrosses: true })}
        wrong={wrong}
        label={label}
      />
    </div>
  );
}
