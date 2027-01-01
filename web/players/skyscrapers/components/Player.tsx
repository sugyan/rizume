import {
  useReducer,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type { BoardCell, Puzzle, GameAction } from "../state/types";
import type {
  Difficulty,
  HintResult,
  SkyscrapersEngine,
} from "../engine/types";
import { CheckResult } from "../../shared/CheckResult";
import { Controls } from "../../shared/Controls";
import { ConfirmDialog } from "../../shared/Dialog";
import { focusedNear, show } from "../../shared/dom";
import { Header } from "../../shared/Frame";
import { HintPanel } from "../../shared/HintPanel";
import { NextPuzzleButton, Solved } from "../../shared/Solved";
import { MessagesContext, useMessages } from "../messages/context";
import { defaultMessages, type Messages } from "../messages/default-messages";
import { createInitialState, gameReducer } from "../state/reducer";
import { entryRefusal, type EntryRefusal } from "../state/refusal";
import { hintPlace, hintWhole, relevantCells } from "../utils/hint";
import { blockedValuesAt, boardsEqual } from "../utils/board";
import { shownBoard } from "../utils/candidates";
import { PuzzleGrid } from "./PuzzleGrid";
import { Palette } from "./Palette";
import { HintPlace, HintStep } from "./HintText";

const DOUBLE_TAP_MS = 350;

/** The rows and columns that each arrow key moves by. */
const ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/**
 * The digit on a key, whatever Shift or the layout of the keyboard makes of it. `NaN` for
 * any other key.
 */
function digitOf({ key, code }: KeyboardEvent): number {
  return Number(/^\d$/.test(key) ? key : /^Digit(\d)$/.exec(code)?.[1]);
}

/** The hint on screen. */
interface OpenHint {
  result: HintResult;
  /** 0 is where to look, and 1 why and what follows. */
  part: number;
}

/** Why there is none. */
interface NoHint {
  /** What the engine said when it failed, or `null` if it found no step. */
  failure: string | null;
}

/** Why a key or a button did nothing. */
interface Refusal {
  /** Another one for each press. */
  id: number;
  reason: EntryRefusal;
  /** The number, or `null` if there was nothing to erase. */
  value: number | null;
}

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
export function Player({ messages = defaultMessages, ...props }: PlayerProps) {
  return (
    <MessagesContext value={messages}>
      <PuzzleSession key={puzzleKey(props.puzzle, props.solution)} {...props} />
    </MessagesContext>
  );
}

// Identifies a puzzle by its givens, clues and solution.
function puzzleKey({ board, clues }: Puzzle, solution: number[][]): string {
  return JSON.stringify([
    board.map((row) => row.map((cell) => (cell.given ? cell.value : null))),
    [clues.top, clues.bottom, clues.left, clues.right],
    solution,
  ]);
}

/**
 * Calls one of the host's callbacks. An error it throws is reported, as an
 * uncaught one would be, instead of being thrown into the player, where it
 * would leave the input or the hint request that called it half done.
 */
function callHost<A extends unknown[]>(
  callback: ((...args: A) => void) | undefined,
  ...args: A
): void {
  try {
    callback?.(...args);
  } catch (error) {
    if (typeof reportError === "function") reportError(error);
    else console.error(error);
  }
}

function PuzzleSession({
  puzzle,
  solution,
  engine,
  difficulty,
  assist = "hint",
  celebrate = true,
  onNewPuzzle,
  onNextPuzzle,
  nextPuzzlePending = false,
  autoCandidates,
  onAutoCandidatesChange,
  onShowHowToPlay,
  onComplete,
  onAction,
  onHintRequest,
}: Omit<PlayerProps, "messages">) {
  const t = useMessages();
  const [state, reducerDispatch] = useReducer(
    gameReducer,
    { puzzle, solution, autoCandidates },
    ({ puzzle, solution, autoCandidates }) =>
      createInitialState(puzzle, solution, { autoCandidates }),
  );
  const shown = shownBoard(state);

  // Whether this session is on screen. Once it is unmounted (a different
  // puzzle remounts it) or an <Activity> hides it, an engine's late answer
  // would reach no reducer the player shows, yet the host would record it.
  const liveRef = useRef(false);
  useLayoutEffect(() => {
    liveRef.current = true;
    return () => {
      liveRef.current = false;
    };
  }, []);

  // Every action goes through here, so the host hears of each one, including
  // those the player dispatches by itself. The latest callbacks are read
  // through refs, as onComplete is below.
  const onActionRef = useRef(onAction);
  const onHintRequestRef = useRef(onHintRequest);
  useEffect(() => {
    onActionRef.current = onAction;
    onHintRequestRef.current = onHintRequest;
  }, [onAction, onHintRequest]);
  // How many times this play used Check and Hint, shown on their buttons.
  // They count what the host hears of: each CHECK action, including the ones
  // Hint runs, and each hint request. Undo, Redo and Reset leave them as they
  // are, since the player was told something all the same.
  const [checksUsed, setChecksUsed] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const rawDispatch = useCallback((action: GameAction) => {
    if (action.type === "CHECK") setChecksUsed((count) => count + 1);
    // Queued before the host hears of it. The reducer applies it at the next
    // render all the same, and an action the host's callback sets off (by
    // pressing a key, say) is then applied after this one, in the order the
    // host heard of them.
    reducerDispatch(action);
    callHost(onActionRef.current, action);
  }, []);

  // The help the host lets the player ask for. Hint checks the entries before
  // it gives a step, so it never comes without Check.
  const allowCheck = assist !== "none";
  const allowHint = assist === "hint";

  // Which button found out what is wrong on the board as it is now. A change to
  // the board takes the answer away, and so does the next hint.
  const [checkedBy, setCheckedBy] = useState<"check" | "hint" | null>(null);
  const [hint, setHint] = useState<OpenHint | null>(null);
  const [noHint, setNoHint] = useState<NoHint | null>(null);
  // Why the last press did nothing, until the player does something else.
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // These answers stand below the buttons, where a low window may not reach.
  const answerRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (checksUsed > 0) show(answerRef.current);
  }, [checksUsed]);
  useEffect(() => {
    if (noHint) show(answerRef.current);
  }, [noHint]);
  useEffect(() => {
    if (!refusal) return;
    show(answerRef.current);
    // It is about the selected cell, which has the focus and stays in view.
    const cell = rootRef.current?.querySelector("[role=gridcell]:focus");
    show(cell ?? null);
  }, [refusal]);
  // The board of a hint request that the engine hasn't answered yet.
  const [askedBoard, setAskedBoard] = useState<BoardCell[][] | null>(null);
  // The number that the board highlights. That is nothing in the game, so a replay
  // doesn't show it.
  const [highlight, setHighlight] = useState<number | null>(null);
  const toggleHighlight = (value: number) =>
    setHighlight((lit) => (lit === value ? null : value));
  // The question on screen, before Reset or before the puzzle is left.
  const [asking, setAsking] = useState<"reset" | "leave" | null>(null);
  const lastTapRef = useRef<{ r: number; c: number; t: number } | null>(null);
  const keysHelpId = useId();

  // Hint requests are numbered, and `handleHint` shows an answer only if its
  // request is still the latest: once the board has changed, Hint can be asked
  // again while the engine works.
  const hintRequestRef = useRef(0);
  // Counts the actions that may have changed the board (see `dispatch`), so
  // `handleHint` can tell whether any came while the engine worked.
  const boardEditsRef = useRef(0);
  // The board on screen, to compare with the one an answer is about.
  const boardRef = useRef(state.board);
  useLayoutEffect(() => {
    boardRef.current = state.board;
  }, [state.board]);
  // Whether a cell was selected or deselected since the latest hint request.
  const selectionChangedRef = useRef(false);
  // Whether the player may ask for hints now, for an answer that arrives
  // after the host left Hint out.
  const allowHintRef = useRef(allowHint);
  useLayoutEffect(() => {
    allowHintRef.current = allowHint;
  }, [allowHint]);

  // Hint looks busy while the engine works on the board on screen. Once the
  // board changes, the answer on its way will be dropped, so there is nothing
  // to wait for; undoing back to that board makes it worth waiting for again.
  const hintPending =
    askedBoard !== null && boardsEqual(askedBoard, state.board);

  // Tell the host about each completion once, when `completed` turns true.
  // The effect also re-runs while the board stays completed (React re-creates
  // effects when an `<Activity>` boundary is shown again, and on Fast
  // Refresh), so remember whether this completion was reported: refs survive
  // those re-runs. The latest onComplete is read through a ref, so a host that
  // passes a new function on every render is still called once.
  const onCompleteRef = useRef(onComplete);
  const reportedRef = useRef(false);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    if (!state.completed) {
      reportedRef.current = false;
    } else if (!reportedRef.current) {
      reportedRef.current = true;
      onCompleteRef.current?.();
    }
  }, [state.completed]);

  const dispatch = useCallback(
    (action: GameAction) => {
      setRefusal(null);
      // Any board-modifying action invalidates the current hint. One still
      // being computed is checked against the board when it arrives, since
      // these actions don't always change the board (see `handleHint`).
      switch (action.type) {
        case "SET_VALUE":
        case "CLEAR_CELL":
        case "TOGGLE_CANDIDATE":
        case "CLEAR_CANDIDATES":
        case "RESET":
        case "APPLY_HINT":
        case "UNDO":
        case "REDO":
          boardEditsRef.current++;
          setCheckedBy(null);
          setHint(null);
          setNoHint(null);
          break;
        case "SELECT_CELL":
        case "DESELECT":
          selectionChangedRef.current = true;
          break;
        default:
          break;
      }
      rawDispatch(action);
    },
    [rawDispatch],
  );

  const handleHint = useCallback(async () => {
    setRefusal(null);
    setHintsUsed((count) => count + 1);
    callHost(onHintRequestRef.current);
    // An answer that is still due for an earlier board is dropped when it
    // arrives.
    const request = ++hintRequestRef.current;

    // Pre-check: any user-placed value disagreeing with the solution makes
    // the solver's "next step" reasoning unsound — surface that first.
    const errors = new Set<string>();
    const n = puzzle.n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const v = state.board[r][c].value;
        if (v !== null && !state.board[r][c].given && v !== solution[r][c]) {
          errors.add(`${r},${c}`);
        }
      }
    }
    if (errors.size > 0) {
      setAskedBoard(null);
      rawDispatch({ type: "CHECK" });
      setCheckedBy("hint");
      setNoHint(null);
      return;
    }

    setCheckedBy(null);
    setNoHint(null);

    // The engine passes over a step that the candidates of the board show already. A
    // cell without any would have it begin with what goes without saying, so it gets
    // those that every row and column leaves, whether the cells show them or not.
    const asked = state.board;
    const boardEdits = boardEditsRef.current;
    selectionChangedRef.current = false;
    setAskedBoard(asked);
    let result: HintResult | null = null;
    let failure: string | null = null;
    try {
      result = await engine.requestHint(
        puzzle,
        shownBoard({ board: asked, autoCandidates: true }),
      );
    } catch (e) {
      failure = e instanceof Error ? e.message : String(e);
    } finally {
      // Answered, one way or another: Hint stops looking busy, unless a newer
      // request is pending.
      if (hintRequestRef.current === request) setAskedBoard(null);
    }
    // Hint was pressed again for a newer board, and that answer is the one to
    // show.
    if (hintRequestRef.current !== request) return;
    // The session was unmounted, or an <Activity> hid it, while the engine
    // worked: drop the answer, as no one saw it arrive. Hint has stopped
    // looking busy (see `finally`), so it can be asked again.
    if (!liveRef.current) return;
    // The host left Hint out while the engine worked: drop the answer too.
    // Hidden, it would still deselect the cell, for a hint no one sees.
    if (!allowHintRef.current) return;
    // The engine may answer late (IPC, a remote API). If the board
    // changed meanwhile, the result is about a board that's gone, and its
    // Apply would overwrite the user's newer entries: drop it, leaving the
    // panel and the selection alone. Actions that left the board as it was, or
    // led back to it, don't count.
    if (
      boardEditsRef.current !== boardEdits &&
      !boardsEqual(boardRef.current, asked)
    ) {
      return;
    }
    if (result === null) {
      setNoHint({ failure });
      return;
    }
    setHint({ result, part: 0 });
    // What the board marks from now on is what the hint is about.
    setHighlight(null);
    // Deselect, so the next input can't land in a cell that was selected
    // before asking for the hint. A cell selected while waiting was picked
    // after asking, so it stays selected.
    if (!selectionChangedRef.current) rawDispatch({ type: "DESELECT" });
  }, [engine, puzzle, solution, state.board, rawDispatch]);

  // A hint, or why there is none, shows only while hints are allowed: a host
  // that leaves Hint out mid-play hides the one on screen.
  const shownHint = allowHint ? hint : null;
  const shownNoHint = allowHint ? noHint : null;

  const selectedCell =
    state.selectedCell !== null
      ? state.board[state.selectedCell[0]][state.selectedCell[1]]
      : null;
  const isSelected = (row: number, col: number) =>
    state.selectedCell?.[0] === row && state.selectedCell[1] === col;
  // The cell that was selected last: Tab leads to it, and so does an arrow key
  // while no cell is selected or has the focus.
  const [lastCell, setLastCell] = useState<[number, number]>([0, 0]);
  if (state.selectedCell !== null && state.selectedCell !== lastCell) {
    setLastCell(state.selectedCell);
  }

  const cellElements = () =>
    Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>("[role=gridcell]") ?? [],
    );
  // A cell is selected when it gets the focus, as from Tab, but not when it gets it
  // here, after what happened to the selection already.
  const givingFocusRef = useRef(false);
  const giveFocus = (element: HTMLElement | null, options?: FocusOptions) => {
    if (element === null || focusedNear(element) === element) return;
    givingFocusRef.current = true;
    element.focus(options);
    givingFocusRef.current = false;
  };
  const focusCell = (row: number, col: number, options?: FocusOptions) =>
    giveFocus(cellElements()[row * puzzle.n + col], options);
  // Takes the focus from a button, which the next Space would press.
  const focusBoard = () => {
    if (state.selectedCell === null)
      giveFocus(rootRef.current, { preventScroll: true });
    else focusCell(...state.selectedCell, { preventScroll: true });
  };

  /**
   * Puts a number into the selected cell, or with `noting` into its notes, and takes out
   * one that is there. With `null` it erases what the cell has.
   */
  const enter = (value: number | null, noting = false) => {
    const reason = entryRefusal(state, value, noting);
    if (reason !== null) {
      setRefusal((last) => ({ id: (last?.id ?? 0) + 1, reason, value }));
    } else if (value === null) {
      const type =
        selectedCell?.value === null ? "CLEAR_CANDIDATES" : "CLEAR_CELL";
      dispatch({ type });
    } else if (noting) {
      dispatch({ type: "TOGGLE_CANDIDATE", value });
    } else if (selectedCell?.value === value) {
      dispatch({ type: "CLEAR_CELL" });
    } else {
      dispatch({ type: "SET_VALUE", value });
    }
    focusBoard();
  };

  /** What the keys do while the player has the focus, or something in it. */
  const handleKeyDown = (event: KeyboardEvent) => {
    // What has keys of its own in the player marks them as used.
    if (event.defaultPrevented) return;
    const { key } = event;
    const target = event.target as Element;
    // The player's dialogs have the focus while they are open, and Tab, Space and
    // the like do there what they always do. A dialog of the host can hold the
    // player.
    const dialog = target.closest("dialog");
    if (dialog !== null && rootRef.current?.contains(dialog)) return;

    if (event.ctrlKey || event.metaKey || event.altKey) {
      // Ctrl/Cmd+Z takes a step back, and with Shift, or as Ctrl+Y, does it again.
      // They stay with the browser while there is no step, and leave a hint open.
      const letter = event.altKey ? "" : key.toLowerCase();
      const undo = letter === "z" && !event.shiftKey;
      const redo = event.shiftKey
        ? letter === "z"
        : letter === "y" && event.ctrlKey;
      if (
        (undo && state.history.length > 0) ||
        (redo && state.undone.length > 0)
      ) {
        event.preventDefault();
        dispatch({ type: undo ? "UNDO" : "REDO" });
      }
      return;
    }

    const arrow = ARROWS[key];
    if (arrow) {
      event.preventDefault();
      const { n } = puzzle;
      const focused = cellElements().findIndex((cell) => cell === target);
      const from =
        state.selectedCell ??
        (focused >= 0 ? [Math.floor(focused / n), focused % n] : null);
      const [row, col] = from
        ? from.map((at, i) => Math.min(Math.max(at + arrow[i], 0), n - 1))
        : lastCell;
      if (!isSelected(row, col)) dispatch({ type: "SELECT_CELL", row, col });
      focusCell(row, col);
      return;
    }

    if (key === "Escape") {
      if (shownHint) setHint(null);
      else if (state.selectedCell !== null) dispatch({ type: "DESELECT" });
      else if (highlight !== null) setHighlight(null);
      // It is for what the player is in, such as a dialog of the host.
      else return;
      event.preventDefault();
      return;
    }

    const digit = digitOf(event);
    const erases = digit === 0 || key === "Backspace" || key === "Delete";
    if (!erases && !(digit <= puzzle.n)) return;
    event.preventDefault();
    // A key that is held down is one press: the next ones would take it back, or
    // fill the history.
    if (event.repeat) return;
    if (erases) enter(null);
    else if (event.shiftKey) enter(digit, true);
    else if (state.selectedCell === null) toggleHighlight(digit);
    else enter(digit);
  };

  // Whether the board has an entry or a note of the player.
  const hasEntries = state.board.some((row) =>
    row.some(
      (cell) =>
        !cell.given && (cell.value !== null || cell.candidates.size > 0),
    ),
  );
  const applyHint = (hint: HintResult) =>
    dispatch({
      type: "APPLY_HINT",
      actions: hint.step.actions,
      sync: { cells: relevantCells(hint), candidates: hint.candidates },
    });

  return (
    <div
      ref={rootRef}
      // A press beside the cells gives it the focus, or a page does, and then the
      // arrow keys lead onto the board.
      role="group"
      aria-label={t.title}
      tabIndex={-1}
      data-takes-keys=""
      className="flex flex-col items-center p-5 outline-none sm:p-8"
      // With `data-quiet` no cell shows that it has the focus: nobody is at the keys.
      // It is not rendered, so that `focusPlayer` can set it as well.
      onPointerDownCapture={({ currentTarget }) =>
        currentTarget.setAttribute("data-quiet", "")
      }
      onKeyDownCapture={({ currentTarget }) =>
        currentTarget.removeAttribute("data-quiet")
      }
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        // Tapping the outer container's empty area (not grid/palette/etc.)
        // clears any current selection.
        if (e.target === e.currentTarget && state.selectedCell !== null) {
          dispatch({ type: "DESELECT" });
        }
      }}
    >
      <div className="mb-5 w-full">
        <Header
          messages={t}
          title={t.title}
          difficulty={difficulty ? t.difficulties[difficulty] : undefined}
          onShowHowToPlay={onShowHowToPlay}
          onNewPuzzle={
            onNewPuzzle &&
            (() => {
              // A game in progress is not thrown away without a question.
              if (hasEntries && !state.completed) setAsking("leave");
              else onNewPuzzle();
            })
          }
        />
      </div>
      <PuzzleGrid
        puzzle={puzzle}
        board={shown}
        selectedCell={state.selectedCell}
        highlightValue={highlight}
        errors={state.errors}
        completed={state.completed}
        celebrate={celebrate}
        hint={
          shownHint &&
          (shownHint.part === 0 ? hintPlace : hintWhole)(shownHint.result)
        }
        lastCell={lastCell}
        onCellFocus={(row, col) => {
          if (!givingFocusRef.current && !isSelected(row, col)) {
            dispatch({ type: "SELECT_CELL", row, col });
          }
        }}
        describedBy={keysHelpId}
        onCellClick={(row, col) => {
          const cell = shown[row][col];
          const now = Date.now();
          const prev = lastTapRef.current;
          const isDouble =
            prev !== null &&
            prev.r === row &&
            prev.c === col &&
            now - prev.t <= DOUBLE_TAP_MS;

          if (
            isDouble &&
            !cell.given &&
            cell.value === null &&
            cell.candidates.size > 0
          ) {
            const blocked = blockedValuesAt(state.board, row, col);
            const effective: number[] = [];
            for (const v of cell.candidates) {
              if (!blocked.has(v)) effective.push(v);
            }
            if (effective.length === 1) {
              const only = effective[0];
              if (!isSelected(row, col)) {
                dispatch({ type: "SELECT_CELL", row, col });
              }
              dispatch({ type: "SET_VALUE", value: only });
              focusCell(row, col, { preventScroll: true });
              lastTapRef.current = null;
              return;
            }
          }

          lastTapRef.current = { r: row, c: col, t: now };

          // A press on a number highlights it, and the next one on the same cell
          // takes that back.
          if (isSelected(row, col)) {
            dispatch({ type: "DESELECT" });
            if (cell.value === highlight) setHighlight(null);
            giveFocus(rootRef.current, { preventScroll: true });
          } else {
            dispatch({ type: "SELECT_CELL", row, col });
            if (cell.value !== null) setHighlight(cell.value);
            focusCell(row, col, { preventScroll: true });
          }
        }}
      />
      <p id={keysHelpId} hidden>
        {t.rules.keyboardText}
      </p>
      {allowHint && (
        <HintPanel
          messages={t.controls}
          hint={
            shownHint && {
              name: t.hint.techniques[shownHint.result.step.technique],
              part: shownHint.part,
              parts: 2,
              text:
                shownHint.part === 0 ? (
                  <HintPlace hint={shownHint.result} />
                ) : (
                  <HintStep
                    hint={shownHint.result}
                    board={shownBoard({ ...state, autoCandidates: true })}
                  />
                ),
              action: {
                label: t.controls.hintApply,
                onPress: () => applyHint(shownHint.result),
              },
            }
          }
          onPart={(part) => setHint((open) => open && { ...open, part })}
          onClose={() => setHint(null)}
          player={rootRef}
        />
      )}
      {/* The puzzle's own input. Below it, the controls any puzzle has. */}
      <Palette
        state={state}
        highlight={highlight}
        onHighlight={(value) => {
          toggleHighlight(value);
          focusBoard();
        }}
        onNumber={(value) => enter(value)}
        onNote={(value) => enter(value, true)}
        onErase={() => enter(null)}
        onAutoCandidatesChange={(on) => {
          dispatch({ type: "SET_AUTO_CANDIDATES", on });
          callHost(onAutoCandidatesChange, on);
        }}
      />
      <Controls
        messages={t.controls}
        canUndo={state.history.length > 0}
        onUndo={() => dispatch({ type: "UNDO" })}
        canReset={hasEntries}
        onReset={() => setAsking("reset")}
        check={
          allowCheck && {
            onPress: () => {
              dispatch({ type: "CHECK" });
              setCheckedBy("check");
            },
            used: checksUsed,
            disabled: state.completed,
          }
        }
        hint={
          allowHint && {
            onPress: handleHint,
            used: hintsUsed,
            disabled: state.completed || shownHint !== null,
            busy: hintPending,
          }
        }
      />
      {/* It keeps its height while it is empty, so that nothing moves. */}
      <div className="mt-2 flex min-h-5 w-full max-w-md items-center justify-center gap-4">
        <p
          ref={answerRef}
          role="status"
          className="scroll-mb-2 text-center text-sm"
        >
          {state.completed ? (
            <Solved messages={t.controls} />
          ) : refusal ? (
            // A new element for each press, and for each check, so that a
            // screen reader says the same answer again.
            <span key={refusal.id}>{t.palette.refused(refusal)}</span>
          ) : checkedBy ? (
            <CheckResult
              key={checksUsed}
              messages={t.controls}
              mistakes={state.errors.size}
              more={
                checkedBy === "hint"
                  ? t.hint.fixFirst(state.errors.size)
                  : undefined
              }
            />
          ) : (
            shownNoHint &&
            (shownNoHint.failure === null
              ? t.hint.none
              : t.hint.failed(shownNoHint.failure))
          )}
        </p>
        {state.completed && onNextPuzzle && (
          <NextPuzzleButton
            label={
              nextPuzzlePending ? t.form.generating : t.controls.nextPuzzle
            }
            onPress={onNextPuzzle}
            busy={nextPuzzlePending}
          />
        )}
      </div>
      {asking === "reset" && (
        <ConfirmDialog
          title={t.resetTitle}
          message={t.resetMessage}
          confirmLabel={t.controls.reset}
          cancelLabel={t.cancel}
          onConfirm={() => {
            setAsking(null);
            dispatch({ type: "RESET" });
          }}
          onCancel={() => setAsking(null)}
        />
      )}
      {asking === "leave" && (
        <ConfirmDialog
          title={t.leaveTitle}
          message={t.leaveMessage}
          confirmLabel={t.leaveConfirm}
          cancelLabel={t.cancel}
          onConfirm={() => {
            setAsking(null);
            onNewPuzzle?.();
          }}
          onCancel={() => setAsking(null)}
        />
      )}
    </div>
  );
}
