import { Board, type BoardHighlight } from "../../players/guchopa";
import { useGuchopaTheme } from "../appearance";
import { useText } from "../i18n/language";
import { PUZZLE, SOLUTION } from "./guchopa-3-example";

/** The paper in the fourth row, and the cell that it wins against. */
const WINNER = { row: 3, col: 3 };
const LOSER = { row: 3, col: 4 };

/** The example after a first deduction, from the sign between those two. */
const CELLS = PUZZLE.givens.map((row, r) =>
  row.map((hand, c) =>
    r === LOSER.row && c === LOSER.col ? SOLUTION[r][c] : hand,
  ),
);

const HIGHLIGHT: BoardHighlight = {
  cells: [WINNER, LOSER],
  edges: [{ ...WINNER, dir: "right" }],
};

/** A guchopa puzzle with three hands, which shows what a sign says. */
export default function GuchopaSign() {
  const t = useText();
  const theme = useGuchopaTheme();
  return (
    <Board
      puzzle={PUZZLE}
      cells={CELLS}
      highlight={HIGHLIGHT}
      interactive={false}
      label={t.home.guchopaSign}
      theme={theme}
    />
  );
}
