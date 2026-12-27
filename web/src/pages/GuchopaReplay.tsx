import {
  Board as GuchopaBoard,
  violationMarks,
  violations,
  type Hand,
  type Puzzle,
} from "../../players/guchopa";
import { useGuchopaTheme } from "../appearance";
import DailyReplay, {
  type ReplayBoardProps,
  type ReplayPageProps,
} from "../DailyReplay";
import { solveGuchopa } from "../engine/guchopa";
import { playBackGuchopa, type GuchopaView } from "../replay/guchopa";

/** A replay of a daily guchopa puzzle. */
export default function GuchopaReplay(props: ReplayPageProps) {
  return (
    <DailyReplay
      {...props}
      genre="guchopa-2"
      solve={solveGuchopa}
      playBack={playBackGuchopa}
      Board={Board}
    />
  );
}

function Board({
  puzzle,
  view: { board, selected, flagged, solved },
  label,
}: ReplayBoardProps<Puzzle, Hand[][], GuchopaView>) {
  return (
    <div className="w-full max-w-md">
      <GuchopaBoard
        puzzle={puzzle}
        cells={board}
        selected={selected}
        flagged={flagged}
        // What breaks a rule, as the player marks it during the play.
        marks={violationMarks(violations(puzzle, board), board)}
        solved={solved}
        celebrate={false}
        interactive={false}
        label={label}
        theme={useGuchopaTheme()}
      />
    </div>
  );
}
