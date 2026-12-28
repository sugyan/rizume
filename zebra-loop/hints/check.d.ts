import { type Hint } from "../engine/hint";
import { type Board, type Puzzle, type Solution } from "../types";
/**
 * Whether an answer of the engine is a hint that the player can show for this
 * board. An engine may have none, or be of a later version with a technique that
 * the player does not know, so an answer is taken for a hint only if
 *
 * - it has every field of its kind, with places that are on this board and
 *   whole numbers, and with the counts that the puzzle gives at its grid lines;
 * - its technique is the one that its reason belongs to;
 * - the marks that it offers are those of the solution, each on a side of its
 *   own that takes a mark and has none;
 * - a reason that names the one side that it decides offers the mark for that
 *   side and no other;
 * - the mark that a what-if refutes is not that of the solution;
 * - a count of colours decides something, and only where a side is open;
 * - the marks that it calls mistakes contradict the solution;
 * - the board is solved, if it says so.
 *
 * It does not count again what a reason says of the board, nor follow the
 * deduction.
 */
export declare function isHint(answer: unknown, puzzle: Puzzle, solution: Solution, board: Board): answer is Hint;
