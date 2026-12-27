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
import type { GuchopaGenre } from "../guchopa";
import { usePlayerText } from "../i18n/language";
import { playBackGuchopa, type GuchopaView } from "../replay/guchopa";

/** A replay of a daily puzzle of either of guchopa's games. */
export default function GuchopaReplay(
  props: ReplayPageProps & { genre: GuchopaGenre },
) {
  return (
    <DailyReplay
      {...props}
      solve={solveGuchopa}
      playBack={playBackGuchopa}
      Board={Board}
    />
  );
}

function Board({
  puzzle,
  view: {
    board: { cells, notes },
    selected,
    flagged,
    solved,
  },
  label,
}: ReplayBoardProps<Puzzle, Hand[][], GuchopaView>) {
  return (
    <div className="w-full max-w-md">
      <GuchopaBoard
        puzzle={puzzle}
        cells={cells}
        notes={notes}
        selected={selected}
        flagged={flagged}
        // What breaks a rule, as the player marks it during the play.
        marks={violationMarks(violations(puzzle, cells), cells)}
        solved={solved}
        celebrate={false}
        interactive={false}
        label={label}
        // Their order gives each hand of a note its place, as in the play.
        symbols={usePlayerText("guchopa").symbols}
        theme={useGuchopaTheme()}
      />
    </div>
  );
}
