import { type KeyboardEvent, type PointerEvent } from "react";
import { type Board, type Puzzle, type Solution } from "../types";
import type { Highlight } from "../hints/picture";
import type { ColourSplit } from "../utils/colour-split";
import type { Derived } from "../utils/derive";
/** A wall or a black cell that has just refused a stroke. */
export type Refusal = {
    kind: "wall";
    side: number;
} | {
    kind: "cell";
    cell: number;
};
/** What makes a board take input, see `useBoardInput`. */
export type BoardHandlers = Record<"onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel", (event: PointerEvent<SVGSVGElement>) => void>;
/** What the board needs of the keys, see `useBoardKeys`. */
export interface BoardCursor {
    cell: number;
    /**
     * What an arrow key is awaited for, if one is: the cross of a side, or the
     * split of the count of its grid line.
     */
    waiting: false | "cross" | "split";
    onKeyDown: (event: KeyboardEvent<SVGSVGElement>) => void;
    /** Called when a pointer takes over, or the focus leaves the board. */
    onLeave: () => void;
    /** The id of the text that says how to play with the keys. */
    describedBy: string;
}
export interface BoardViewProps {
    puzzle: Puzzle;
    /** The marks of a player: lines and crosses. */
    board?: Board;
    /**
     * The finished loop. It is drawn alone, in the colour of a solved puzzle, in
     * place of the marks of `board`.
     */
    loop?: Solution;
    /**
     * What `derive` gives for the marks: the automatic crosses, the tallies of
     * the counts, and what breaks a rule, which is drawn in the warning colour:
     * lines, the cells that have too many of them, and counts.
     */
    derived?: Derived;
    /**
     * The sides whose marks are wrong. Each has a dashed ring round it, and is
     * drawn like any other mark besides.
     */
    wrong?: ReadonlySet<number>;
    /**
     * What a hint points at, and the marks it offers: cells, grid lines, a chain of
     * cells and ghosts, all in the colours of a hint, but for what is `broken`.
     */
    highlight?: Highlight;
    /** The accessible name of the board. */
    label?: string;
}
interface BoardDrawingProps extends BoardViewProps {
    /** What lights up because it refused a stroke. */
    refused?: readonly Refusal[];
    /** The grid line whose count is split by colour, with its places. */
    inspected?: ColourSplit;
    /** Makes the board take the pointer and the focus. */
    handlers?: BoardHandlers;
    /** Makes the board take the keys, beside `handlers`. */
    cursor?: BoardCursor;
}
/** Draws a puzzle and what is marked on it, for looking at only. */
export declare function BoardView(props: BoardViewProps): import("react").JSX.Element;
/**
 * The drawing of a board, which `<Player>` also makes playable. It is an SVG
 * that fills the width it is given up to a maximum (see `.zebra-board` in
 * `styles.css`, which also has the colours).
 *
 * The top left corner of the board is the origin of the drawing, and a cell is
 * 100 units wide. The layers are groups with a `data-layer`, from the bottom:
 * `background`, `shading`, `lit-cells`, `crowded`, `grid`, `black`, `frame`,
 * `inspected`, `lit`, `walls`, `marks`, `places`, `ghosts`, `labels`, `refused`,
 * `cursor`. `crowded` and those of a hint, `lit-cells`, `lit` and `ghosts`, are
 * there only with something in them. So are `inspected` and `places`: the band
 * along the grid line whose count is split by colour, and the markers of its
 * places, which lie over the lines that cross it there. Cells have a `data-cell`,
 * walls, lines, crosses and places a `data-side`, grid lines and their counts a
 * `data-line` (`v1` for the vertical line 1, `h1` for the horizontal one) and,
 * with `derived`, a `data-state`. The root has the compact form of the puzzle as its
 * `data-puzzle`, for whoever wants to take the puzzle out of a page.
 */
export declare function BoardDrawing({ puzzle, board, loop, derived, wrong, refused, highlight, inspected, label, handlers, cursor, }: BoardDrawingProps): import("react").JSX.Element;
export {};
