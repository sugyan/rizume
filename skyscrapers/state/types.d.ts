export type ClueValue = number | null;
export interface Puzzle {
    n: number;
    board: BoardCell[][];
    clues: {
        top: ClueValue[];
        bottom: ClueValue[];
        left: ClueValue[];
        right: ClueValue[];
    };
}
export interface BoardCell {
    value: number | null;
    given: boolean;
    /** The notes. What an empty cell shows can be other numbers (`shownBoard`). */
    candidates: Set<number>;
}
/** What the number keys once wrote, which stored plays still tell. Nothing goes by it. */
export type InputMode = "answer" | "candidate";
export interface HistorySnapshot {
    board: BoardCell[][];
    errors: Set<string>;
    completed: boolean;
}
export interface GameState {
    puzzle: Puzzle;
    solution: number[][];
    board: BoardCell[][];
    selectedCell: [number, number] | null;
    errors: Set<string>;
    completed: boolean;
    inputMode: InputMode;
    /** Whether empty cells show what their row and column leave them (`shownBoard`). */
    autoCandidates: boolean;
    /** The board before each step that Undo takes back, the latest last. */
    history: HistorySnapshot[];
    /** The board after each step that was undone, the next to redo last. */
    undone: HistorySnapshot[];
}
export type GameAction = {
    type: "SELECT_CELL";
    row: number;
    col: number;
} | {
    type: "DESELECT";
} | {
    type: "SET_VALUE";
    value: number;
} | {
    type: "CLEAR_CELL";
} | {
    type: "TOGGLE_CANDIDATE";
    value: number;
} | {
    type: "CLEAR_CANDIDATES";
}
/** Of stored plays: the player no longer does it. */
 | {
    type: "SET_INPUT_MODE";
    mode: InputMode;
} | {
    type: "SET_AUTO_CANDIDATES";
    on: boolean;
} | {
    type: "RESET";
} | {
    type: "CHECK";
} | {
    type: "UNDO";
} | {
    type: "REDO";
}
/** Of stored plays: the player no longer does it. */
 | {
    type: "FILL_ALL_CANDIDATES";
} | {
    type: "APPLY_HINT";
    actions: ReadonlyArray<{
        kind: "place";
        row: number;
        col: number;
        value: number;
    } | {
        kind: "eliminate";
        row: number;
        col: number;
        value: number;
    }>;
    sync?: {
        cells: ReadonlyArray<[number, number]>;
        candidates: number[][][];
    };
};
