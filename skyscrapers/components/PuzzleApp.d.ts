import { type Difficulty } from "../engine/types";
import type { SkyscrapersEngine } from "../engine/types";
import { type Messages } from "../messages/default-messages";
/** A puzzle to generate: grid size, RNG seed, and an optional target difficulty. */
export interface PuzzleRequest {
    n: number;
    seed: bigint;
    difficulty?: Difficulty;
}
export interface PuzzleAppProps {
    /**
     * Engine used for generation and hints, such as `wasmEngine`. Keep the
     * reference stable across renders.
     */
    engine: SkyscrapersEngine;
    /**
     * Puzzle to generate automatically on first render — used by hosts that
     * restore a puzzle from somewhere outside the component (the web app reads
     * it from the URL query string). Only the value present on the first render
     * is read; later changes are ignored.
     */
    initialRequest?: PuzzleRequest | null;
    /**
     * Called after the user generates a puzzle from the form, so the host can
     * record it (the web app writes it back to the URL). Not called for
     * `initialRequest`, whose parameters the host already knows.
     */
    onGenerated?: (n: number, seed: string, difficulty: Difficulty | null) => void;
    /** Called when the user leaves a puzzle via "New Puzzle". */
    onCleared?: () => void;
    /** Whether a completed board celebrates, as for `<Player>`. */
    celebrate?: boolean;
    /** Called when the user completes a puzzle, as for `<Player>`. */
    onComplete?: () => void;
    /**
     * Every text of the form, the player and How to Play. English by default.
     * They can change at any time, during a play as well.
     */
    messages?: Messages;
}
/**
 * The full single-puzzle app: generation form, `<Player>`, and the How to Play
 * modal.
 *
 * What the host does with a puzzle, such as keeping it in the URL, stays there
 * via plain callbacks. A host with nothing to keep in sync can leave every
 * callback out.
 */
export declare function PuzzleApp({ engine, initialRequest, onGenerated, onCleared, celebrate, onComplete, messages: t, }: PuzzleAppProps): import("react").JSX.Element;
