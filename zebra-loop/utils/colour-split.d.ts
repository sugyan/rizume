import { type Line } from "../grid";
import type { Marks } from "../state/types";
import { type Puzzle } from "../types";
/** The colour of the cell before a place. */
export type Kind = "dark" | "light";
/** A place that has a line, or that can still take one. */
export interface Place {
    side: number;
    kind: Kind;
    /** Whether it has a line. */
    drawn: boolean;
}
/** A counted grid line by the colours, with what the board has on it. */
export interface ColourSplit {
    line: Line;
    count: number;
    /** Per kind, how many crossings there are, and how many of them are drawn. */
    dark: {
        need: number;
        drawn: number;
    };
    light: {
        need: number;
        drawn: number;
    };
    /** Its places that are not closed, from the top or from the left. */
    places: readonly Place[];
}
/**
 * How many times the loop crosses a grid line at places of either kind. `null`
 * if the grid line has no count, or one that no loop can meet: an odd one, or
 * one that is smaller than the surplus of a colour asks for.
 */
export declare function crossingsByKind(puzzle: Puzzle, line: Line): Record<Kind, number> | null;
/**
 * The split of a grid line on a board. The sides with an automatic cross are
 * those of `autoCrosses`; like every cross they close their place. `null` where
 * `crossingsByKind` is.
 */
export declare function splitByColour(puzzle: Puzzle, marks: Marks, autoCrosses: readonly number[], line: Line): ColourSplit | null;
