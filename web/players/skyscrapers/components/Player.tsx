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
import { hintPlace, hintWhole, relevantCells } from "../utils/hint";
import {
  blockedValuesAt,
  boardsEqual,
  withAllCandidatesFilled,
} from "../utils/board";
import { PuzzleGrid } from "./PuzzleGrid";
import { NumberPad } from "./NumberPad";
import { SkyscrapersTools } from "./SkyscrapersTools";
import { HintPlace, HintStep } from "./HintText";

const DOUBLE_TAP_MS = 350;

/** The rows and columns that each arrow key moves by. */
const ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** The hint on screen. */
interface OpenHint {
  result: HintResult;
  /** 0 is where to look, and 1 why and what follows. */
  part: number;
  /** Whether Hint filled in memo marks for it. */
  filledMemo: boolean;
}

/** Why there is none. */
interface NoHint {
  /** What the engine said when it failed, or `null` if it found no step. */
  failure: string | null;
  /** Whether Hint filled in memo marks all the same. */
  filledMemo: boolean;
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
  onShowHowToPlay?: () => void;
  /**
   * Called when every cell matches the solution, when "Solved!" appears.
   * Called again if the player undoes a value and completes the board again.
   */
  onComplete?: () => void;
  /**
   * Called with every action that reaches the board's reducer, just before
   * the reducer applies it: the player's input, Undo, Reset and Check, and
   * the actions the player dispatches by itself, such as the memo marks Hint
   * fills in and the check Hint runs when an entry is wrong. Actions that
   * leave the state as it was are reported too. Feeding the reported actions,
   * in order, through `gameReducer` from `createInitialState(puzzle,
   * solution)`, both exported by this package, rebuilds the game after each
   * of them, so a host can record a play and replay it. The host adds its own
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
  onShowHowToPlay,
  onComplete,
  onAction,
  onHintRequest,
}: Omit<PlayerProps, "messages">) {
  const t = useMessages();
  const [state, reducerDispatch] = useReducer(
    gameReducer,
    { puzzle, solution },
    ({ puzzle, solution }) => createInitialState(puzzle, solution),
  );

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
  // The answer of either stands below the buttons, where a low window may not
  // reach.
  const answerRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (checksUsed > 0) show(answerRef.current);
  }, [checksUsed]);
  useEffect(() => {
    if (noHint) show(answerRef.current);
  }, [noHint]);
  // The board of a hint request that the engine hasn't answered yet, with the
  // memo marks that Hint filled in.
  const [askedBoard, setAskedBoard] = useState<BoardCell[][] | null>(null);
  const [filterValue, setFilterValue] = useState<number | null>(null);
  // Whether the player ever pressed Space, which chooses what the number keys do.
  const [modeSwitched, setModeSwitched] = useState(false);
  // The question on screen, before Reset or before the puzzle is left.
  const [asking, setAsking] = useState<"reset" | "leave" | null>(null);
  const lastTapRef = useRef<{ r: number; c: number; t: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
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
        case "FILL_ALL_CANDIDATES":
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

    // The hint engine reads the user's pencil marks to produce a meaningful
    // candidate diff. Any empty cell with no marks would otherwise leave the
    // solver without a baseline to reason from, so fill in candidates for
    // every such cell first and surface that to the user as a notice on the
    // hint panel. Cells the user has already marked are left alone.
    const filledBoard = withAllCandidatesFilled(state.board);
    // The auto-fill is a board mutation the user sees regardless of how the
    // hint request resolves, so keep the notice tied to that fact — not to
    // whether a hint was actually produced.
    const filledMemo = filledBoard !== state.board;
    if (filledMemo) {
      rawDispatch({ type: "FILL_ALL_CANDIDATES" });
    }

    const boardEdits = boardEditsRef.current;
    selectionChangedRef.current = false;
    setAskedBoard(filledBoard);
    let result: HintResult | null = null;
    let failure: string | null = null;
    try {
      result = await engine.requestHint(puzzle, filledBoard);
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
    // panel and the selection alone. An action that left the board as it was
    // (Fill memo with nothing left to fill, a digit on a given) doesn't count.
    if (
      boardEditsRef.current !== boardEdits &&
      !boardsEqual(boardRef.current, filledBoard)
    ) {
      return;
    }
    if (result === null) {
      setNoHint({ failure, filledMemo });
      return;
    }
    setHint({ result, part: 0, filledMemo });
    // Deselect, so the next input can't land in a cell that was selected
    // before asking for the hint. A cell selected while waiting was picked
    // after asking, so it stays selected.
    if (!selectionChangedRef.current) rawDispatch({ type: "DESELECT" });
  }, [engine, puzzle, solution, state.board, rawDispatch]);

  // A hint, or why there is none, shows only while hints are allowed: a host
  // that leaves Hint out mid-play hides the one on screen.
  const shownHint = allowHint ? hint : null;
  const shownNoHint = allowHint ? noHint : null;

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
    if (state.selectedCell === null) giveFocus(rootRef.current);
    else focusCell(...state.selectedCell, { preventScroll: true });
  };
  /** Does what a button of the number pad is for. */
  const onPad = (action: GameAction) => {
    dispatch(action);
    focusBoard();
  };
  // Whether the browser marks what has the focus: a button that the mouse pressed has
  // it as well, without a mark.
  const focusMarkedRef = useRef(true);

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

    if (key === " ") {
      // It presses a button that is marked, and those of a hint, but not the one that
      // the mouse pressed last.
      if (
        target.closest("button") !== null &&
        (focusMarkedRef.current || target.closest("[data-slot=hint]") !== null)
      ) {
        return;
      }
      event.preventDefault();
      if (event.repeat) return;
      dispatch({
        type: "SET_INPUT_MODE",
        mode: state.inputMode === "answer" ? "candidate" : "answer",
      });
      setModeSwitched(true);
      focusBoard();
      return;
    }

    if (key === "Escape") {
      if (shownHint) setHint(null);
      else if (state.selectedCell !== null) dispatch({ type: "DESELECT" });
      else if (filterValue !== null) setFilterValue(null);
      // It is for what the player is in, such as a dialog of the host.
      else return;
      event.preventDefault();
      return;
    }

    const clears = key === "0" || key === "Backspace" || key === "Delete";
    const digit = Number(key);
    if (!clears && !(digit >= 1 && digit <= puzzle.n)) return;
    event.preventDefault();
    // A key that is held down is one press: the next ones would take it back, or
    // fill the history.
    if (event.repeat) return;
    if (state.selectedCell === null) {
      if (!clears) setFilterValue((prev) => (prev === digit ? null : digit));
      return;
    }
    const [row, col] = state.selectedCell;
    const memo = state.inputMode === "candidate";
    if (!clears) {
      dispatch({ type: memo ? "TOGGLE_CANDIDATE" : "SET_VALUE", value: digit });
    } else if (!state.board[row][col].given) {
      dispatch({ type: memo ? "CLEAR_CANDIDATES" : "CLEAR_CELL" });
    }
    focusBoard();
  };

  // Whether the board has an entry or a memo mark of the player.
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
  const selectedCell =
    state.selectedCell !== null
      ? state.board[state.selectedCell[0]][state.selectedCell[1]]
      : null;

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
      onFocus={(e) => {
        focusMarkedRef.current = e.target.matches(":focus-visible");
      }}
      onClick={(e) => {
        // Tapping the outer container's empty area (not grid/numpad/etc.)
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
        board={state.board}
        selectedCell={state.selectedCell}
        highlightValue={filterValue}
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
          const cell = state.board[row][col];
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

          if (isSelected(row, col)) {
            dispatch({ type: "DESELECT" });
            giveFocus(rootRef.current, { preventScroll: true });
          } else {
            dispatch({ type: "SELECT_CELL", row, col });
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
                  <HintPlace
                    hint={shownHint.result}
                    filledMemo={shownHint.filledMemo}
                  />
                ) : (
                  <HintStep hint={shownHint.result} board={state.board} />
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
      {/* The puzzle's own input: the number pad and the tools that go with
          it. Below them, the controls any puzzle has. */}
      <NumberPad
        n={puzzle.n}
        board={state.board}
        keysWriteMemo={state.inputMode === "candidate"}
        currentValue={selectedCell?.value ?? null}
        currentCandidates={selectedCell?.candidates ?? null}
        answerDisabled={selectedCell === null || selectedCell.given}
        memoDisabled={
          selectedCell === null ||
          selectedCell.given ||
          selectedCell.value !== null
        }
        onAnswer={(value) => onPad({ type: "SET_VALUE", value })}
        onClearAnswer={() => onPad({ type: "CLEAR_CELL" })}
        onToggleCandidate={(value) =>
          onPad({ type: "TOGGLE_CANDIDATE", value })
        }
        onClearCandidates={() => onPad({ type: "CLEAR_CANDIDATES" })}
      />
      <SkyscrapersTools
        n={puzzle.n}
        highlightValue={filterValue}
        onHighlightChange={setFilterValue}
        onFillCandidates={() => dispatch({ type: "FILL_ALL_CANDIDATES" })}
      />
      <hr className="my-4 w-full max-w-md border-gray-200 dark:border-slate-700" />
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
          {checkedBy && (
            // A new element for each check, so that a screen reader says the
            // same answer again.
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
          )}
          {shownNoHint && (
            <>
              {shownNoHint.failure === null
                ? t.hint.none
                : t.hint.failed(shownNoHint.failure)}
              {shownNoHint.filledMemo &&
                t.controls.sentenceGap + t.hint.autoFilledWithout}
            </>
          )}
          {state.completed && <Solved messages={t.controls} />}
          {modeSwitched && !checkedBy && !shownNoHint && !state.completed && (
            // Said each time, but on screen only while it is not as usual.
            <span className={state.inputMode === "answer" ? "sr-only" : ""}>
              {t.controls.numberKeys(state.inputMode === "candidate")}
            </span>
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
