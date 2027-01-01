import type { ReactNode } from "react";
import type { CluePosition, HintAction, Line } from "../engine/types";
import type { EntryRefusal } from "../state/refusal";
/** A cell, by its row and column, counted from 1. */
declare function cell(row: number, col: number): string;
/** What a step does to the board. */
declare function actions(actions: readonly HintAction[]): string;
/** What a screen reader hears of a cell. */
export interface CellDescription {
    row: number;
    col: number;
    value: number | null;
    /** What an empty cell shows as what it can still take, without what is crossed out. */
    candidates: readonly number[];
    given: boolean;
    wrong: boolean;
    /** Those of its row and column, with whether a full line breaks them. */
    clues: readonly {
        side: "top" | "bottom" | "left" | "right";
        value: number;
        broken: boolean;
    }[];
}
/**
 * Every text the player shows, in English, the only language in this package.
 * A host shows another language, or other words, by passing its own texts in
 * the same shape as `messages`.
 *
 * A text with values in it is a function that builds the whole sentence, since
 * another language may put them in another order.
 */
export declare const defaultMessages: {
    resetMessage: string;
    leaveMessage: string;
    /** The board, for a screen reader. */
    board: {
        label: (n: number) => string;
        /** A cell: what is in it, and the clues of its row and column. */
        cell: ({ row, col, value, candidates, given, wrong, clues, }: CellDescription) => string;
    };
    /** The buttons under the board. */
    palette: {
        /** What a screen reader calls each row of them. */
        highlights: string;
        numbers: string;
        notes: string;
        highlight: (value: number) => string;
        /** How many of the number are still to be placed, which its button shows as bars. */
        left: (count: number) => string;
        note: (value: number) => string;
        erase: string;
        /** The switch. Its button has room for one short word of it. */
        autoCandidates: string;
        auto: string;
        /** Why a press does nothing. `value` is `null` for the button that erases. */
        refused: ({ reason, value, }: {
            reason: EntryRefusal;
            value: number | null;
        }) => string;
    };
    /** The controls that every player has. */
    controls: import("../../shared/messages").ControlsMessages;
    hint: {
        techniques: {
            "naked-singles": string;
            "hidden-singles": string;
            "clue-pruning": string;
            "visibility-analysis": string;
            "naked-sets": string;
            "x-wing": string;
            "xy-chain": string;
            "als-xz": string;
            "prefix-permutation": string;
            "simple-permutation": string;
            "permutation-enumeration": string;
            "dual-clue-permutation": string;
            "simple-forcing-chain": string;
            "full-forcing-chain": string;
        };
        descriptions: {
            "naked-singles": string;
            "hidden-singles": string;
            "clue-pruning": string;
            "visibility-analysis": string;
            "naked-sets": string;
            "x-wing": string;
            "xy-chain": string;
            "als-xz": string;
            "prefix-permutation": string;
            "simple-permutation": string;
            "permutation-enumeration": string;
            "dual-clue-permutation": string;
            "simple-forcing-chain": string;
            "full-forcing-chain": string;
        };
        cell: typeof cell;
        actions: typeof actions;
        /**
         * Where to look, which stands under the description until the player asks
         * for more. It names no value that the step is about to place or eliminate,
         * but for a fish, which can't be found without one.
         */
        places: {
            "single-candidate": ({ row, col }: {
                kind: "single-candidate";
                row: number;
                col: number;
            }) => string;
            "unique-in-line": (reason: {
                kind: "unique-in-line";
                line: Line;
                value: number;
            }) => string;
            "set-in-line": (reason: {
                kind: "set-in-line";
                line: Line;
                cells: [number, number][];
                values: number[];
            }) => string;
            "fish-pattern": (reason: {
                kind: "fish-pattern";
                value: number;
                base_lines: Line[];
                cover_lines: Line[];
            }) => string;
            "permutation-elimination": (reason: {
                kind: "permutation-elimination";
                line: Line;
                clue: CluePosition;
            }) => string;
            "dual-clue-permutation-elimination": (reason: {
                kind: "dual-clue-permutation-elimination";
                line: Line;
                clue_a: CluePosition;
                clue_b: CluePosition;
            }) => string;
            "xy-chain-elimination": (reason: {
                kind: "xy-chain-elimination";
                chain: [number, number][];
                eliminated_value: number;
            }) => string;
            "als-xz-elimination": (reason: {
                kind: "als-xz-elimination";
                als_a: [number, number][];
                als_b: [number, number][];
                rcc_value: number;
                eliminated_value: number;
            }) => string;
            "forcing-chain-elimination": (reason: {
                kind: "forcing-chain-elimination";
                assumed_cell: [number, number];
                assumed_value: number;
            }) => string;
            "initial-clue-constraint": (reason: {
                kind: "initial-clue-constraint";
                clue: CluePosition;
            }) => string;
            "visibility-forcing": (reason: {
                kind: "visibility-forcing";
                line: Line;
                clue: CluePosition;
            }) => string;
        };
        /** Why the solver took a step, in plain language. */
        reasons: {
            "single-candidate": ({ row, col }: {
                kind: "single-candidate";
                row: number;
                col: number;
            }) => string;
            "unique-in-line": (reason: {
                kind: "unique-in-line";
                line: Line;
                value: number;
            }) => string;
            "set-in-line": (reason: {
                kind: "set-in-line";
                line: Line;
                cells: [number, number][];
                values: number[];
            }) => string;
            "fish-pattern": (reason: {
                kind: "fish-pattern";
                value: number;
                base_lines: Line[];
                cover_lines: Line[];
            }) => string;
            "permutation-elimination": (reason: {
                kind: "permutation-elimination";
                line: Line;
                clue: CluePosition;
            }) => string;
            "dual-clue-permutation-elimination": (reason: {
                kind: "dual-clue-permutation-elimination";
                line: Line;
                clue_a: CluePosition;
                clue_b: CluePosition;
            }) => string;
            "xy-chain-elimination": (reason: {
                kind: "xy-chain-elimination";
                chain: [number, number][];
                eliminated_value: number;
            }) => string;
            "als-xz-elimination": (reason: {
                kind: "als-xz-elimination";
                als_a: [number, number][];
                als_b: [number, number][];
                rcc_value: number;
                eliminated_value: number;
            }) => string;
            "forcing-chain-elimination": (reason: {
                kind: "forcing-chain-elimination";
                assumed_cell: [number, number];
                assumed_value: number;
            }) => string;
            "initial-clue-constraint": (reason: {
                kind: "initial-clue-constraint";
                clue: CluePosition;
            }) => string;
            "visibility-forcing": (reason: {
                kind: "visibility-forcing";
                line: Line;
                clue: CluePosition;
            }) => string;
        };
        /** Above the candidates that the solver sees in each cell of the step. */
        candidates: string;
        confirmed: (value: number) => string;
        fixFirst: (mistakes: number) => string;
        none: string;
        failed: (message: string) => string;
    };
    form: import("../../shared/messages").FormMessages;
    /** How to play. The example's texts are about the grid that it shows. */
    rules: {
        goal: string;
        goalText: ReactNode;
        clues: string;
        cluesText: ReactNode;
        example: string;
        exampleText: ReactNode;
        /** What becomes of each building of the row, in order. */
        exampleBuildings: ReactNode[];
        exampleResult: string;
        play: string;
        /** One paragraph for each. */
        playTexts: ReactNode[];
        keyboard: string;
        keyboardText: string;
    };
    howToPlay: string;
    close: string;
    gotIt: string;
    resetTitle: string;
    leaveTitle: string;
    leaveConfirm: string;
    cancel: string;
    newPuzzle: string;
    difficultyLabel: (name: string) => string;
    madeOf: (choices: readonly string[], difficulty: string | null) => string;
    seedOf: (seed: string) => string;
    title: string;
    difficulties: Record<"easy" | "medium" | "hard" | "expert" | "master", string>;
};
/** Every text the player shows, by the place that shows it. */
export type Messages = typeof defaultMessages;
export {};
