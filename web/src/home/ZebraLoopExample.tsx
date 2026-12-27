import {
  BoardView,
  type Puzzle,
  type Solution,
} from "../../players/zebra-loop";
import { useText } from "../i18n/language";

/** An easy 5×5 puzzle with a black cell, a wall and one number. */
const PUZZLE: Puzzle = {
  n: 5,
  black: [6],
  walls: [17],
  vertical: [null, null, null, null],
  horizontal: [null, 4, null, null],
};

const SOLUTION: Solution = {
  n: 5,
  lines: [
    0, 1, 2, 3, 6, 9, 14, 16, 18, 19, 20, 24, 25, 27, 28, 29, 30, 31, 33, 34,
    35, 36, 37, 39,
  ],
};

/** A solved Zebra Loop puzzle, which shows what its number counts. */
export default function ZebraLoopExample() {
  const t = useText();
  return (
    <BoardView
      puzzle={PUZZLE}
      loop={SOLUTION}
      label={t.home.zebraLoopExample}
    />
  );
}
