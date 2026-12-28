import { type ReactNode } from "react";
import type { Technique } from "../engine/hint";
import type { ZebraLoopEngine } from "../engine/types";
import type { Messages } from "../messages/types";
import type { GameAction } from "../state/types";
import type { Assist, Board, Difficulty, Puzzle, Solution } from "../types";
export interface PlayerProps {
    /**
     * The puzzle to play, with its `solution`. Passing a different puzzle or
     * solution starts that puzzle from scratch: the marks, the undo history and
     * the completion are reset. An equal one passed again keeps the progress.
     */
    puzzle: Puzzle;
    solution: Solution;
    /**
     * The marks that the game starts with, for a host that kept them from
     * `onBoardChange`. They are read once per puzzle, like the puzzle itself, and
     * those that do not fit it are left out. There is nothing to undo at first.
     * A board that is complete is shown as completed, without a call of
     * `onComplete`: nothing was completed now.
     */
    initialBoard?: Board;
    engine: ZebraLoopEngine;
    /** The difficulty of the puzzle, which the header then shows. */
    difficulty?: Difficulty;
    /**
     * The help the player may ask for, which uses the solution: `"hint"`, the
     * default, shows Check and Hint, `"check"` only Check, and `"none"` neither.
     * A host that ranks plays can leave them out where help would not be fair.
     * With `"hint"` a tap on a number, or C and an arrow key, also shows how its
     * crossings split by the colours of the cells, which uses the puzzle alone.
     */
    assist?: Assist;
    /**
     * Whether the switch for the automatic crosses is on, for a host that keeps
     * it, with `onAutoCrossesChange`. By default the player keeps it itself: it
     * is on at first, and stays as it is from puzzle to puzzle for as long as
     * the player is mounted.
     */
    autoCrosses?: boolean;
    /** Called when the player turns that switch. */
    onAutoCrossesChange?: (on: boolean) => void;
    /**
     * The texts, hints included, for a host that has its own: in another language
     * than English, or in other words. By default `defaultMessages`.
     */
    messages?: Messages;
    /**
     * Whether the header has the name of the puzzle as its heading, an `<h1>`,
     * which it has by default. For a host whose page has a heading of its own.
     */
    showTitle?: boolean;
    /**
     * Shows a "New puzzle" link that calls it. While the board has marks and is
     * not completed, the player is asked first.
     */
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
     * A line of the host about the puzzle, above the header. The board makes room
     * for it, and where the player has a column beside the board, it is in there.
     */
    notice?: ReactNode;
    /**
     * A line of the host under everything else, such as where the puzzle comes
     * from. Under the board it has no part in the height that the player fits into
     * the window.
     */
    footer?: ReactNode;
    /**
     * Shows a "?" button that calls it, and makes the name of the technique in a
     * hint a button that does. While a hint of a technique is open, both give that
     * technique, for `<HowToPlayModal technique>`.
     */
    onShowHowToPlay?: (technique?: Technique) => void;
    /**
     * Called when the lines are the loop of the solution. Called again if the
     * player undoes a step and completes the loop again.
     */
    onComplete?: () => void;
    /**
     * Called with every action that reaches the reducer, just before the reducer
     * applies it. Actions that leave the game as it was are reported too.
     * Feeding the reported actions, in order, through `gameReducer` from
     * `createInitialState(puzzle, solution, initialBoard)`, both exported by this
     * package, rebuilds the game after each of them, so a host can record a play and
     * replay it. The host adds its own timestamps.
     *
     * An error the callback throws is reported with `reportError` (logged where
     * there is none), and the game carries on. The same goes for the other
     * callbacks that tell of the play: `onBoardChange`, `onComplete`,
     * `onHintRequest` and `onAutoCrossesChange`.
     */
    onAction?: (action: GameAction) => void;
    /**
     * Called with the marks on the board after every action that changes them,
     * and before `onComplete`. A host that keeps them can hand them in as
     * `initialBoard` later. A stroke counts once it has ended, and an Undo in the
     * middle of one together with it.
     */
    onBoardChange?: (board: Board) => void;
    /**
     * Called each time the player asks for a hint, before the engine answers,
     * whether or not a hint comes back.
     */
    onHintRequest?: () => void;
}
/**
 * The play surface for one puzzle.
 *
 * The session below reads `puzzle` and `solution` once, when it mounts, so it
 * is remounted whenever they change to another puzzle. The key is built from
 * their content rather than their identity, so that a host that builds an
 * equal puzzle on every render keeps the player's progress. The switch for the
 * automatic crosses is a preference and not part of a session.
 */
export declare function Player(props: PlayerProps): import("react").JSX.Element;
