import { useCallback, useEffect, useState } from "react";
import type { Stored, SubmitError } from "./plays";
import type { TimedEvent } from "./replay/log";
import { PlayRecorder, type PlayerAction } from "./replay/recorder";
import { usePageActive } from "./use-page-active";

/**
 * How long the finished board shows before the result: first on its own, and
 * then with the stamp on it (`--animate-stamp` in index.css).
 */
const RESULT_DELAY_MS = 1500;

/** All there is to store of a completed play, but for the board. */
export interface Completed<Action> {
  timeMs: number;
  hintsUsed: number;
  checksUsed: number;
  events: readonly TimedEvent<Action>[];
}

/** What the Worker answers of a play of any kind of puzzle. */
export type Saved = Stored<{ play: { timeMs: number } }>;

/** A play completed on this visit. */
export interface Finish<Action, S extends Saved> {
  completed: Completed<Action>;
  /** When it was completed, epoch ms. */
  at: number;
  /** Null until it is stored. */
  saved: S | null;
  /** Why it couldn't be stored, or null. */
  error: SubmitError | null;
}

/** The visitor's play of the puzzle on the page, as `useTimedPlay` has it. */
export interface TimedPlayState<Action extends PlayerAction, S extends Saved> {
  /** Its timer. Null before Start. */
  recorder: PlayRecorder<Action> | null;
  paused: boolean;
  /** Null until the board is complete. */
  finish: Finish<Action, S> | null;
  /** The result's dialog, which comes a moment after the finish. */
  result: "later" | "open" | "closed";
  start: () => void;
  /** Sends the completed play again. */
  retry: () => void;
  showResult: () => void;
  closeResult: () => void;
  /** What the genre's player calls. */
  reports: {
    onComplete: () => void;
    onAction: (action: Action) => void;
    onHintRequest: () => void;
  };
}

/**
 * A play of the puzzle on the page, from Start to its result (docs/design.md,
 * 6.1). The timer stands still while the page is hidden or has lost focus.
 * `submit` stores the completed play, and `onStart` is called at Start. Keep the
 * same `submit` across renders.
 */
export function useTimedPlay<Action extends PlayerAction, S extends Saved>(
  submit: (completed: Completed<Action>) => Promise<S | SubmitError>,
  onStart?: () => void,
): TimedPlayState<Action, S> {
  const [recorder, setRecorder] = useState<PlayRecorder<Action> | null>(null);
  const [finish, setFinish] = useState<Finish<Action, S> | null>(null);
  const active = usePageActive();
  const paused = recorder !== null && finish === null && !active;
  useEffect(() => {
    if (recorder === null) return;
    if (active) recorder.resume();
    else recorder.pause();
  }, [recorder, active]);

  const onAction = useCallback(
    (action: Action) => recorder?.record({ kind: "action", action }),
    [recorder],
  );
  const onHintRequest = useCallback(
    () => recorder?.record({ kind: "hint" }),
    [recorder],
  );

  // Sends a completed play, and again when the player tries again.
  const save = useCallback(
    (completed: Completed<Action>) => {
      const settle = (saved: S | null, error: SubmitError | null) =>
        setFinish((current) =>
          current?.completed === completed
            ? { ...current, saved, error }
            : current,
        );
      settle(null, null);
      submit(completed).then(
        (answer) =>
          answer.status === "error"
            ? settle(null, answer)
            : settle(answer, null),
        (error: unknown) =>
          settle(null, {
            status: "error",
            code: null,
            message: error instanceof Error ? error.message : String(error),
            retry: true,
          }),
      );
    },
    [submit],
  );

  // Only the first completion counts: undoing a value and completing the
  // board again changes nothing.
  const onComplete = useCallback(() => {
    if (recorder === null || recorder.finished) return;
    const { timeMs, events } = recorder.finish();
    const { hintsUsed, checksUsed } = recorder;
    const completed = { timeMs, hintsUsed, checksUsed, events };
    setFinish({ completed, at: Date.now(), saved: null, error: null });
    save(completed);
  }, [recorder, save]);

  // The result opens over the page, and leaves a note above the board. Behind
  // the dialog, the page goes to its top, where the board and the note are.
  const finished = finish !== null;
  const [result, setResult] = useState<"later" | "open" | "closed">("later");
  useEffect(() => {
    if (!finished) return;
    const timeout = setTimeout(() => {
      setResult("open");
      window.scrollTo(0, 0);
    }, RESULT_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [finished]);

  return {
    recorder,
    paused,
    finish,
    result,
    start: () => {
      setRecorder(new PlayRecorder(() => performance.now()));
      onStart?.();
      // "Play again" is below everyone's times, which leave the page now.
      window.scrollTo(0, 0);
    },
    retry: () => finish && save(finish.completed),
    showResult: () => setResult("open"),
    closeResult: () => setResult("closed"),
    reports: { onComplete, onAction, onHintRequest },
  };
}
