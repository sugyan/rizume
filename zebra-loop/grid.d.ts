/**
 * Ids for the cells, sides, points and grid lines of an `n`×`n` board. They
 * are the ids of the Rust crates, on which the wire format rests: both sides
 * must agree on every one of them.
 *
 * - A cell is `r * n + c`.
 * - A side is the border between two neighbouring cells. Vertical sides come
 *   first, `r * (n - 1) + c` between `(r, c)` and `(r, c + 1)`, then the
 *   horizontal ones, `n * (n - 1) + r * n + c` between `(r, c)` and
 *   `(r + 1, c)`.
 * - A point is a corner of cells, `pr * (n + 1) + pc`; point `(pr, pc)` is the
 *   top left corner of cell `(pr, pc)`.
 */
/** The smallest and the largest board size. */
export declare const MIN_N = 2;
export declare const MAX_N = 16;
/** A compass direction; rows grow to the south, columns to the east. */
export type Dir = "N" | "E" | "S" | "W";
/** Every direction, in the order in which lists per direction are given. */
export declare const DIRS: readonly Dir[];
/**
 * A full line of the grid, from frame to frame. `index` runs over `1..n-1`:
 * the vertical line `index` separates the columns `index - 1` and `index`, the
 * horizontal one the rows `index - 1` and `index`.
 */
export interface Line {
    vertical: boolean;
    index: number;
}
/**
 * The id arithmetic of an `n`×`n` board. It holds no tables. Rows, columns and
 * ids that are passed in must be on the board; only sizes and grid lines are
 * checked.
 */
export declare class Grid {
    readonly n: number;
    /** Throws a `RangeError` if `n` is not a whole number in `2..=16`. */
    constructor(n: number);
    get nCells(): number;
    cell(r: number, c: number): number;
    /** `[row, column]` of a cell. */
    cellRC(cell: number): [number, number];
    /** The checkerboard: a cell is dark when `row + column` is even. */
    isDark(cell: number): boolean;
    /** The neighbouring cell in direction `d`; `null` beyond the frame. */
    neighbor(cell: number, d: Dir): number | null;
    /** The side of `cell` in direction `d`; `null` on the frame. */
    cellSide(cell: number, d: Dir): number | null;
    /** The corners of `cell`, clockwise: NW, NE, SE, SW. */
    cellPoints(cell: number): [number, number, number, number];
    /** The side that two cells share; `null` if they are not neighbours. */
    sideBetween(a: number, b: number): number | null;
    get nSides(): number;
    /** The number of vertical sides, which is the id of the first horizontal one. */
    get nVSides(): number;
    /** The vertical side between the cells `(r, c)` and `(r, c + 1)`. */
    vSide(r: number, c: number): number;
    /** The horizontal side between the cells `(r, c)` and `(r + 1, c)`. */
    hSide(r: number, c: number): number;
    /** Whether a side is vertical: it separates two cells of one row. */
    isVSide(side: number): boolean;
    /** `r` and `c` as they are passed to `vSide` or `hSide`. */
    sideRC(side: number): [number, number];
    /** The two cells that a side separates: `[west, east]` or `[north, south]`. */
    sideCells(side: number): [number, number];
    /** The grid line that a side lies on. */
    sideLine(side: number): Line;
    /** The two ends of a side: `[top, bottom]` or `[left, right]`. */
    sidePoints(side: number): [number, number];
    /** Every grid line: the vertical ones first, each kind by its index. */
    lines(): Line[];
    /**
     * The sides on a grid line, from the top or from the left. Throws a
     * `RangeError` if the board has no such line.
     */
    lineSides({ vertical, index }: Line): number[];
    get nPoints(): number;
    point(pr: number, pc: number): number;
    /** `[row, column]` of a point, both in `0..=n`. */
    pointRC(point: number): [number, number];
}
