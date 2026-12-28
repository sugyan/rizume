import { type Dir } from "../grid";
import type { Texts } from "../messages/types";
import type { Marks } from "../state/types";
import { type Puzzle } from "../types";
/** What a key of the board has done, or why it has done nothing. */
export type KeyOutcome = 
/** There is nothing to say but what the cell holds. */
{
    kind: "none";
} | {
    kind: "lineDrawn" | "lineErased" | "crossSet" | "crossErased" | "noCell" | "wallInTheWay" | "blackInTheWay";
    /** The direction of the key. */
    d: Dir;
} | {
    kind: "inBlackCell" | "crossWaits" | "crossCancelled" | "splitWaits" | "splitCancelled"
    /** The grid line has no count that can be split by colour. */
     | "noSplit" | "splitEnded" | "undone" | "redone"
    /** The board is completed, and takes no marks. */
     | "solved";
};
/**
 * What a screen reader says after a key: what the key has done, then what the
 * cell of the cursor holds now.
 */
export declare function spokenText(puzzle: Puzzle, marks: Marks, cell: number, outcome: KeyOutcome, texts: Texts): string;
/**
 * What a cell holds, in a fixed order: its place, its lines, its crosses, its
 * walls, the black cells beside it, and where the board ends. A side is named
 * once, a wall beside a black cell as a wall. Of a black cell nothing else is
 * said. The automatic crosses are no marks, and are left out.
 */
export declare function cellText(puzzle: Puzzle, marks: Marks, cell: number, texts: Texts): string;
/**
 * The numbers outside the grid, each with the rows or columns that it stands
 * between; `null` if the puzzle has none.
 */
export declare function countsText(puzzle: Puzzle, texts: Texts): string | null;
