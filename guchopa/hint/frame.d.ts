import type { BoardHighlight } from "../components/Board";
import type { Action, Cell, Edge, Hand, Line, Puzzle, Reason, Technique } from "../engine/types";
import type { Messages } from "../messages";
import { type Grid } from "../state/geometry";
import type { ViolationMarks } from "../state/rules";
import type { SymbolSet } from "../symbols/types";
/**
 * What a frame is for. Every hint starts with a `nudge`. A simple step then
 * has one `explanation`, or several where its argument has stages, as that
 * of a `last-pair`, a `group-count` or a `rectangle` has; a what-if goes on
 * with its `assumption`, an `implication` for every deduction of its chain,
 * the `contradiction` and the `conclusion`. In the three-hand game nearly
 * every argument has stages, also that of a deduction and of a contradiction.
 * `stuck` is the single frame of a board without a hint.
 */
export type HintFrameKind = "nudge" | "explanation" | "assumption" | "implication" | "contradiction" | "conclusion" | "stuck";
/** One way to fill a line, for a frame that lists them. */
export interface HintCompletion {
    /** The hands of the line, from the left or from the top. */
    hands: Hand[];
    /** The accessible name of the row of hands. */
    label: string;
}
/** One way to place the missing hands of a line, for a frame that lists them. */
export interface HintFit {
    /** What the line then holds; `null` for a cell that the way leaves open. */
    hands: (Hand | null)[];
    /** The accessible name of the row. */
    label: string;
}
/** One of the ways to fill a group of empty cells that signs join. */
export interface HintUnitWay {
    /** The hands of the cells, in the order of the line. */
    hands: Hand[];
    /** How many of them are the hand that the frame counts. */
    count: number;
    /** Whether the way is still possible, was out before, or is ruled out by this step. */
    status: "possible" | "out" | "refuted";
    /** The accessible name of the way. */
    label: string;
}
/** A group of empty cells with the ways to fill it. */
export interface HintUnit {
    name: string;
    ways: HintUnitWay[];
}
/** A piece of the text of a frame, in reading order. */
export type HintPiece = 
/** A paragraph. */
{
    kind: "text";
    text: string;
}
/** What the frame arrives at; shown with emphasis. */
 | {
    kind: "conclusion";
    text: string;
}
/** Short items that belong together, such as the cells that are ruled out. */
 | {
    kind: "list";
    items: string[];
}
/**
 * Every way to fill a line, as rows of hands. `placed` are the positions
 * that the board fills already and `agreeing` the empty positions that
 * hold the same hand in every row. `compared` are the two positions of
 * which the text says that they hold the same hand in every row, or
 * different hands in every row, whichever hands these are.
 */
 | {
    kind: "completions";
    rows: HintCompletion[];
    placed: number[];
    agreeing: number[];
    compared?: number[];
}
/** Every way to place one hand in a line. `placed` are the positions that the board fills already. */
 | {
    kind: "fits";
    rows: HintFit[];
    placed: number[];
}
/** The groups of a line with their ways, and in each the number of cells that hold `hand`. */
 | {
    kind: "units";
    hand: Hand;
    units: HintUnit[];
};
/** One stage of a hint: what the panel says and what the board shows with it. */
export interface HintFrame {
    kind: HintFrameKind;
    /** The caption of the frame. */
    title: string;
    pieces: HintPiece[];
    highlight: BoardHighlight;
    /**
     * Cells and signs to show as breaking a rule: the contradiction of a
     * what-if, or what a filling breaks that a frame tries out.
     */
    marks?: ViolationMarks;
}
/** What `hintFrames` needs besides the step. */
export interface HintContext {
    puzzle: Puzzle;
    /** The board the hint was computed on. */
    cells: Grid;
    /** Names the hands. */
    symbols: SymbolSet;
    messages: Messages;
}
export type ReasonOf<Kind extends Reason["kind"]> = Extract<Reason, {
    kind: Kind;
}>;
/**
 * One frame of the explanation of a simple step, without what all of them
 * share. Its highlight has `lines` where the frame is not only about the line
 * of the step, and a `title` stands for the name of the technique.
 */
export interface Stage {
    title?: string;
    pieces: HintPiece[];
    highlight: BoardHighlight;
    marks?: ViolationMarks;
}
export declare function unsupported(what: string): never;
/** What the messages call a technique, and what they say about it. */
export declare function described(technique: Technique, { hints }: Messages): {
    name: string;
    description: string;
};
export declare function lineOfEdge(edge: Edge): Line;
/** Whether a cell belongs to a line. */
export declare function liesIn(line: Line, cell: Cell): boolean;
/** The position of a cell in its line. */
export declare function positionIn(line: Line, cell: Cell): number;
/**
 * Cells or edges of a line in the order of the line. An engine gives them
 * in this order already; the texts name cells from the left or from the
 * top and do not rely on it.
 */
export declare function inOrder<T extends Cell>(line: Line, items: readonly T[]): T[];
/** A list without the entries that repeat an earlier one. */
export declare function distinct<T>(items: readonly T[], key: (item: T) => string): T[];
/**
 * A highlight in which no list names a cell, a sign, a line, a group or a
 * hand in a cell twice: two witnesses of a reason can share a sign, and
 * each of them brings it along.
 */
export declare function withoutRepeats(highlight: BoardHighlight): BoardHighlight;
/** A copy of a board with the hands of some placements on it. */
export declare function withHands(board: Grid, actions: readonly Action[]): (Hand | null)[][];
