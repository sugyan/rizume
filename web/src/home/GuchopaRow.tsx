import { Board } from "../../players/guchopa";
import { useGuchopaTheme } from "../appearance";
import { useText } from "../i18n/language";
import { PUZZLE, SOLUTION } from "./guchopa-2-example";

/**
 * The example after its first deduction: the second row has its two rocks, so
 * the rest of it is paper.
 */
const CELLS = PUZZLE.givens.map((row, r) => (r === 1 ? SOLUTION[r] : row));

const HIGHLIGHT = { lines: [{ row: 1 }] };

/** A guchopa puzzle with a first deduction drawn on it. */
export default function GuchopaRow() {
  const t = useText();
  const theme = useGuchopaTheme();
  return (
    <Board
      puzzle={PUZZLE}
      cells={CELLS}
      highlight={HIGHLIGHT}
      interactive={false}
      label={t.home.guchopaRow}
      theme={theme}
    />
  );
}
