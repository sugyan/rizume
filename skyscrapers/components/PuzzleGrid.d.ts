import type { BoardCell as BoardCellType, Puzzle } from "../state/types";
import type { HintMarks } from "../utils/hint";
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
/**
 * The board with its clues. `<Player>` plays on it, and a host can show a
 * board on its own, such as each step of a replay.
 */
export declare function PuzzleGrid({ puzzle, board, selectedCell, highlightValue, errors, completed, celebrate, hint, onCellClick, onCellFocus, lastCell, describedBy, }: PuzzleGridProps): import("react").JSX.Element;
