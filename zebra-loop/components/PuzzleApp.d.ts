import type { ZebraLoopEngine } from "../engine/types";
import type { Messages } from "../messages/types";
import { type Difficulty } from "../types";
import { type GameStorage } from "../utils/storage";
/** A puzzle to generate. */
export interface PuzzleRequest {
    n: number;
    seed: bigint;
    difficulty?: Difficulty;
}
export interface PuzzleAppProps {
    /**
     * The engine that generates the puzzles and gives the hints. Keep the same
     * one across renders: a puzzle that is being generated starts over with
     * another engine.
     */
    engine: ZebraLoopEngine;
    /**
     * A puzzle to generate right away, for a host that restores one from
     * somewhere, such as a URL. Only that of the first render counts.
     */
    initialRequest?: PuzzleRequest | null;
    /**
     * What the form holds at first, for a host that knows only a part of a
     * puzzle. Only that of the first render counts, and none beside an
     * `initialRequest`, whose values the form has.
     */
    initialForm?: Partial<PuzzleRequest>;
    /**
     * Where to keep the marks on the board, such as `window.sessionStorage`, so
     * that they are there again when the same puzzle comes back after a reload.
     * They are kept until the board is empty or the player leaves the puzzle. The
     * switch for the automatic crosses is kept as well, and nothing else. By
     * default nothing is kept. A storage that throws is one that keeps nothing.
     */
    storage?: GameStorage;
    /**
     * Every text of the form, the player and How to play, for a host that has its
     * own. By default `defaultMessages`.
     */
    messages?: Messages;
    /**
     * Whether the form and the player have the name of the puzzle as their
     * heading, an `<h1>`, which they have by default.
     */
    showTitle?: boolean;
    /**
     * Called with what the player asked for once the puzzle is generated, so
     * that the host can record it: in the form, or with "Next puzzle", which asks
     * for the size and the difficulty of the puzzle before. It is not called for
     * `initialRequest`, which the host knows.
     */
    onGenerated?: (n: number, seed: string, difficulty: Difficulty) => void;
    /**
     * Called when the player leaves a puzzle for the form. After "Next puzzle"
     * that is only where the next one does not come within a second.
     */
    onCleared?: () => void;
    /**
     * Called when the puzzle on the screen is solved, as `onComplete` of
     * `<Player>` is, for a host that celebrates it in its own way.
     */
    onComplete?: () => void;
}
/**
 * The whole app for one puzzle at a time: the form that asks for a puzzle, the
 * player, and How to play.
 *
 * It knows nothing of where it runs. What a host does with the parameters of a
 * puzzle, such as keeping them in the URL, goes through the callbacks.
 */
export declare function PuzzleApp({ engine, initialRequest, initialForm, storage, messages: texts, showTitle, onGenerated, onCleared, onComplete, }: PuzzleAppProps): import("react").JSX.Element;
