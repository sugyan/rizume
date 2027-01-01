import { type Messages } from "./default-messages";
/** The texts of the components in `<Player>`, which sets its `messages`. */
export declare const MessagesContext: import("react").Context<{
    resetMessage: string;
    leaveMessage: string;
    board: {
        label: (n: number) => string;
        cell: ({ row, col, value, memo, given, wrong, clues }: import("./default-messages").CellDescription) => string;
    };
    controls: {
        controlsLabel: string;
        undo: string;
        reset: string;
        check: string;
        hint: string;
        used: (times: number) => string;
        checkNone: string;
        checkSome: (mistakes: number) => string;
        solved: string;
        nextPuzzle: string;
        hintNext: string;
        hintApply: string;
        hintBack: string;
        hintClose: string;
        hintPart: (part: number, parts: number) => string;
        sentenceGap: string;
        numberKeys: (memo: boolean) => string;
        clearMemo: string;
        fillMemo: string;
        highlight: string;
        highlightNumber: string;
        highlighting: (value: number) => string;
        clearHighlight: string;
    };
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
        cell: (row: number, col: number) => string;
        actions: (actions: readonly import("..").HintAction[]) => string;
        places: {
            "single-candidate": ({ row, col }: {
                kind: "single-candidate";
                row: number;
                col: number;
            }) => string;
            "unique-in-line": (reason: {
                kind: "unique-in-line";
                line: import("..").Line;
                value: number;
            }) => string;
            "set-in-line": (reason: {
                kind: "set-in-line";
                line: import("..").Line;
                cells: [number, number][];
                values: number[];
            }) => string;
            "fish-pattern": (reason: {
                kind: "fish-pattern";
                value: number;
                base_lines: import("..").Line[];
                cover_lines: import("..").Line[];
            }) => string;
            "permutation-elimination": (reason: {
                kind: "permutation-elimination";
                line: import("..").Line;
                clue: import("..").CluePosition;
            }) => string;
            "dual-clue-permutation-elimination": (reason: {
                kind: "dual-clue-permutation-elimination";
                line: import("..").Line;
                clue_a: import("..").CluePosition;
                clue_b: import("..").CluePosition;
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
                clue: import("..").CluePosition;
            }) => string;
            "visibility-forcing": (reason: {
                kind: "visibility-forcing";
                line: import("..").Line;
                clue: import("..").CluePosition;
            }) => string;
        };
        reasons: {
            "single-candidate": ({ row, col }: {
                kind: "single-candidate";
                row: number;
                col: number;
            }) => string;
            "unique-in-line": (reason: {
                kind: "unique-in-line";
                line: import("..").Line;
                value: number;
            }) => string;
            "set-in-line": (reason: {
                kind: "set-in-line";
                line: import("..").Line;
                cells: [number, number][];
                values: number[];
            }) => string;
            "fish-pattern": (reason: {
                kind: "fish-pattern";
                value: number;
                base_lines: import("..").Line[];
                cover_lines: import("..").Line[];
            }) => string;
            "permutation-elimination": (reason: {
                kind: "permutation-elimination";
                line: import("..").Line;
                clue: import("..").CluePosition;
            }) => string;
            "dual-clue-permutation-elimination": (reason: {
                kind: "dual-clue-permutation-elimination";
                line: import("..").Line;
                clue_a: import("..").CluePosition;
                clue_b: import("..").CluePosition;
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
                clue: import("..").CluePosition;
            }) => string;
            "visibility-forcing": (reason: {
                kind: "visibility-forcing";
                line: import("..").Line;
                clue: import("..").CluePosition;
            }) => string;
        };
        candidates: string;
        confirmed: (value: number) => string;
        noMarks: string;
        autoFilled: string;
        fixFirst: (mistakes: number) => string;
        none: string;
        failed: (message: string) => string;
        autoFilledWithout: string;
    };
    form: import("../../shared/messages").FormMessages;
    rules: {
        goal: string;
        goalText: import("react").ReactNode;
        clues: string;
        cluesText: import("react").ReactNode;
        example: string;
        exampleText: import("react").ReactNode;
        exampleBuildings: import("react").ReactNode[];
        exampleResult: string;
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
}>;
/** Every text the player shows, as the host wants it. */
export declare function useMessages(): Messages;
