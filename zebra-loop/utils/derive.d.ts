import { type Line } from "../grid";
import type { Marks } from "../state/types";
import { type Puzzle, type Solution } from "../types";
/**
 * How far a counted grid line has come:
 *
 * - `untouched`: no line crosses it yet, and enough can;
 * - `started`: some lines cross it, fewer than its count, and enough can;
 * - `met`: as many lines cross it as its count says;
 * - `broken`: more lines cross it, or too few sides are left for its count.
 */
export type TallyState = "untouched" | "started" | "met" | "broken";
export interface Tally {
    line: Line;
    /** How many times the loop crosses the grid line. */
    count: number;
    /** How many lines cross it now. */
    drawn: number;
    state: TallyState;
}
/** What follows from the marks on a board without knowing its solution. */
export interface Derived {
    /**
     * The sides that get an automatic cross: those without a mark of a cell that
     * has two lines. Empty where the automatic crosses are switched off.
     */
    autoCrosses: readonly number[];
    /**
     * The sides whose lines break the rule of the loop as they stand: those of the
     * crowded cells, and those of a loop that is closed too early.
     */
    broken: ReadonlySet<number>;
    /** The cells with more than two lines, ascending. */
    crowdedCells: readonly number[];
    /** Whether a cell has more than two lines. */
    crowded: boolean;
    /**
     * Whether a loop is closed that does not pass through every open cell. A
     * closed path through a crowded cell is no such loop: the fault is that cell.
     */
    early: boolean;
    /** Whether the lines are one closed loop through every open cell. */
    closed: boolean;
    /** The grid lines with a count, in the order of `Grid.lines`. */
    tallies: readonly Tally[];
}
/** Whether the lines among `marks` are the loop of `solution`. */
export declare function isComplete(marks: Marks, solution: Solution): boolean;
/**
 * Works out what the board shows besides the marks themselves. With
 * `autoCrosses` the automatic crosses are on the board, and a grid line counts
 * them, like every cross, as places that the loop can no longer pass.
 */
export declare function derive(puzzle: Puzzle, marks: Marks, { autoCrosses: withAutoCrosses }: {
    autoCrosses: boolean;
}): Derived;
