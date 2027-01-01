import type { BoardCell as BoardCellType, Puzzle } from "../state/types";
import type { CluePosition, Line } from "../engine/types";
import { useMessages } from "../messages/context";
import type { HintMarks } from "../utils/hint";
import { computeRowColValues } from "../utils/board";
import { brokenClues } from "../utils/clues";
import { ClueCell } from "./ClueCell";
import { BoardCell } from "./BoardCell";

export interface PuzzleGridProps {
  /** The puzzle, whose clues go around the board. */
  puzzle: Puzzle;
  /** The cells to draw, such as a game's `board`. */
  board: BoardCellType[][];
  selectedCell?: [number, number] | null;
  /** The digit to mark, where it is placed and where it can still go. */
  highlightValue?: number | null;
  /** The cells to mark as wrong, each as "row,col", like a game's `errors`. */
  errors?: ReadonlySet<string>;
  /** Whether to draw the board as a finished one. */
  completed?: boolean;
  /** Whether a finished board celebrates by itself. True unless you say so. */
  celebrate?: boolean;
  /** The cells, lines and clues to mark for a hint. */
  hint?: HintMarks | null;
  /**
   * Called with a cell when it is clicked. Without it, the board is only a picture:
   * the cells take neither clicks nor the focus.
   */
  onCellClick?: (row: number, col: number) => void;
  /** Called with a cell when it gets the focus. */
  onCellFocus?: (row: number, col: number) => void;
  /** The cell that Tab leads to while none is selected. */
  lastCell?: [number, number];
  /** The id of a text that says how to play with the keys. */
  describedBy?: string;
}

const NO_ERRORS: ReadonlySet<string> = new Set();

/** The name of a line or a clue in a set, such as "row 2" or "left 2". */
function nameOf(place: Line | CluePosition): string {
  return Object.entries(place)[0].join(" ");
}

/**
 * The board with its clues. `<Player>` plays on it, and a host can show a
 * board on its own, such as each step of a replay.
 */
export function PuzzleGrid({
  puzzle,
  board,
  selectedCell = null,
  highlightValue = null,
  errors = NO_ERRORS,
  completed = false,
  celebrate = true,
  hint = null,
  onCellClick,
  onCellFocus,
  lastCell = [0, 0],
  describedBy,
}: PuzzleGridProps) {
  const t = useMessages();
  const playable = onCellClick !== undefined;
  const [tabRow, tabCol] = selectedCell ?? lastCell;
  const hintCells = new Set(hint?.cells.map(([r, c]) => `${r},${c}`));
  const hintLines = new Set(hint?.lines.map(nameOf));
  const hintClues = new Set(hint?.clues.map(nameOf));
  const { n, clues } = puzzle;
  const { rowVals, colVals } = computeRowColValues(board);
  const broken = brokenClues(puzzle, board);
  const cluesOf = (r: number, c: number) =>
    (["top", "bottom", "left", "right"] as const).flatMap((side) => {
      const at = side === "top" || side === "bottom" ? c : r;
      const value = clues[side][at];
      return value === null ? [] : [{ side, value, broken: broken[side][at] }];
    });
  const rows: React.ReactNode[] = [];

  for (let gridRow = 0; gridRow < n + 2; gridRow++) {
    const cells: React.ReactNode[] = [];
    for (let gridCol = 0; gridCol < n + 2; gridCol++) {
      const key = `${gridRow}-${gridCol}`;

      // Corner cells
      if (
        (gridRow === 0 || gridRow === n + 1) &&
        (gridCol === 0 || gridCol === n + 1)
      ) {
        cells.push(<div key={key} className="size-(--clue)" />);
        continue;
      }

      // Top clues
      if (gridRow === 0 && gridCol >= 1 && gridCol <= n) {
        cells.push(
          <ClueCell
            key={key}
            value={clues.top[gridCol - 1]}
            direction="top"
            broken={broken.top[gridCol - 1]}
            hint={hintClues.has(`top ${gridCol - 1}`)}
            hidden={playable}
          />,
        );
        continue;
      }

      // Bottom clues
      if (gridRow === n + 1 && gridCol >= 1 && gridCol <= n) {
        cells.push(
          <ClueCell
            key={key}
            value={clues.bottom[gridCol - 1]}
            direction="bottom"
            broken={broken.bottom[gridCol - 1]}
            hint={hintClues.has(`bottom ${gridCol - 1}`)}
            hidden={playable}
          />,
        );
        continue;
      }

      // Left clues
      if (gridCol === 0 && gridRow >= 1 && gridRow <= n) {
        cells.push(
          <ClueCell
            key={key}
            value={clues.left[gridRow - 1]}
            direction="left"
            broken={broken.left[gridRow - 1]}
            hint={hintClues.has(`left ${gridRow - 1}`)}
            hidden={playable}
          />,
        );
        continue;
      }

      // Right clues
      if (gridCol === n + 1 && gridRow >= 1 && gridRow <= n) {
        cells.push(
          <ClueCell
            key={key}
            value={clues.right[gridRow - 1]}
            direction="right"
            broken={broken.right[gridRow - 1]}
            hint={hintClues.has(`right ${gridRow - 1}`)}
            hidden={playable}
          />,
        );
        continue;
      }

      // Board cells
      const r = gridRow - 1;
      const c = gridCol - 1;
      const cell = board[r][c];
      const isSelected =
        selectedCell !== null && selectedCell[0] === r && selectedCell[1] === c;
      const isSameValue =
        highlightValue !== null &&
        cell.value !== null &&
        cell.value === highlightValue;
      const isSameCandidate =
        highlightValue !== null &&
        cell.value === null &&
        cell.candidates.has(highlightValue) &&
        !rowVals[r].has(highlightValue) &&
        !colVals[c].has(highlightValue);

      const inHintCell = hintCells.has(`${r},${c}`);
      const inHintLine = hintLines.has(`row ${r}`) || hintLines.has(`col ${c}`);

      let blocked: Set<number> | undefined;
      if (cell.value === null && !cell.given && cell.candidates.size > 0) {
        blocked = new Set<number>();
        for (const v of rowVals[r]) blocked.add(v);
        for (const v of colVals[c]) blocked.add(v);
      }

      cells.push(
        <BoardCell
          key={key}
          value={cell.value}
          given={cell.given}
          candidates={cell.candidates}
          blocked={blocked}
          selected={isSelected}
          sameValue={isSameValue}
          sameCandidate={isSameCandidate}
          hasError={errors.has(`${r},${c}`)}
          completed={completed}
          celebrate={celebrate}
          hintTarget={inHintCell}
          hintLine={inHintLine && !inHintCell}
          row={r}
          col={c}
          n={n}
          onClick={onCellClick && (() => onCellClick(r, c))}
          onFocus={onCellFocus && (() => onCellFocus(r, c))}
          tabStop={r === tabRow && c === tabCol}
          label={
            playable
              ? t.board.cell({
                  row: r,
                  col: c,
                  value: cell.value,
                  // Without those that are crossed out.
                  candidates: [...cell.candidates]
                    .filter((v) => !blocked?.has(v))
                    .sort((a, b) => a - b),
                  given: cell.given,
                  wrong: errors.has(`${r},${c}`),
                  clues: cluesOf(r, c),
                })
              : undefined
          }
        />,
      );
    }
    rows.push(
      <div
        key={gridRow}
        role={playable && gridRow >= 1 && gridRow <= n ? "row" : undefined}
        className="contents"
      >
        {cells}
      </div>,
    );
  }

  return (
    <div
      role={playable ? "grid" : undefined}
      aria-label={playable ? t.board.label(n) : undefined}
      aria-describedby={playable ? describedBy : undefined}
      className="board-sizes grid gap-0 w-fit mx-auto select-none"
      style={
        {
          gridTemplateColumns: `auto repeat(${n}, 1fr) auto`,
          "--n": n,
        } as React.CSSProperties
      }
    >
      {rows}
    </div>
  );
}
