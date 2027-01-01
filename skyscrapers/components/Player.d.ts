import type { Puzzle, GameAction } from "../state/types";
import type { Difficulty, SkyscrapersEngine } from "../engine/types";
import { type Messages } from "../messages/default-messages";
export interface PlayerProps {
    /**
     * The puzzle to play, with its `solution`. Passing a different puzzle or
     * solution starts that puzzle from scratch: the board, undo history and
     * completion are reset.
     */
    puzzle: Puzzle;
    solution: number[][];
    engine: SkyscrapersEngine;
    difficulty?: Difficulty | null;
    /**
     * Every text the player shows, hints and accessible names included. English
     * by default. They can change during a play, which goes on as it was.
     */
    messages?: Messages;
    /**
     * The help the player may ask for, which uses the solution: `"hint"`, the
     * default, shows Check and Hint, `"check"` only Check, and `"none"`
     * neither. Hint checks the entries before it gives a step, and marks the
     * wrong ones, so there is no Hint without Check. A host that ranks plays
     * can leave them out where help would not be fair.
     *
     * Leaving Hint out during a play hides the hint on screen, and drops an
     * answer the engine gives after that.
     */
    assist?: "none" | "check" | "hint";
    /**
     * Whether a completed board celebrates, as it does by default: a wave of
     * rainbow colors runs over its cells. With `false` its cells turn green and
     * nothing moves, for a host that has a celebration of its own, which it can
     * start from `onComplete`.
     */
    celebrate?: boolean;
    onNewPuzzle?: () => void;
    /**
     * Shows a "Next puzzle" button that calls it, beside "Solved!". The host then
     * passes another puzzle.
     */
    onNextPuzzle?: () => void;
    /**
     * Whether that puzzle is still in the making: the button says so and takes no
     * press.
     */
    nextPuzzlePending?: boolean;
    /**
     * Whether empty cells show automatic candidates, the numbers that their row and column
     * don't have, when a game starts. The player has a switch to change that. Read when a
     * game starts; later changes wait for the next puzzle. `false` by default.
     */
    autoCandidates?: boolean;
    /** The switch of the automatic candidates was used, for a host that keeps the choice. */
    onAutoCandidatesChange?: (on: boolean) => void;
    onShowHowToPlay?: () => void;
    /**
     * Called when every cell matches the solution, when "Solved!" appears.
     * Called again if the player undoes a value and completes the board again.
     */
    onComplete?: () => void;
    /**
     * Called with every action that reaches the board's reducer, just before
     * the reducer applies it: the player's input, Undo, Reset and Check, and
     * the actions the player dispatches by itself, such as the check Hint runs
     * when an entry is wrong. Actions that leave the state as it was are
     * reported too. Feeding the reported actions, in order, through
     * `gameReducer` from `createInitialState(puzzle, solution)`, both exported
     * by this package, rebuilds the game after each of them, so a host can
     * record a play and replay it. A game that started with `autoCandidates`
     * needs that as an option of `createInitialState`. The host adds its own
     * timestamps.
     *
     * Nothing is reported once the player is unmounted or hidden by an
     * `<Activity>`: a hint that arrives after that is dropped. An error the
     * callback throws is reported with `reportError` (logged where there is
     * none), and the game carries on.
     */
    onAction?: (action: GameAction) => void;
    /**
     * Called each time the player asks for a hint, before the engine answers,
     * whether or not a hint comes back. An error it throws is reported as for
     * `onAction`, and the hint is still asked for.
     */
    onHintRequest?: () => void;
}
/**
 * The play surface for one puzzle.
 *
 * The session below reads `puzzle` and `solution` once, when it mounts, so it
 * is remounted whenever they change to another puzzle; otherwise its board,
 * history and completion would still belong to the previous one. The key is
 * built from the puzzle's content rather than its object identity, so a host
 * that rebuilds an equal puzzle on every render keeps the player's progress.
 */
export declare function Player({ messages, ...props }: PlayerProps): import("react").JSX.Element;
