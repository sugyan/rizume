import {
  Fragment,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import type { Difficulty } from "../players/shared/difficulty";
import CoveredBoard from "./CoveredBoard";
import { useText } from "./i18n/language";
import { formatTime, type SubmitError } from "./plays";
import type { PlayerAction, PlayRecorder } from "./replay/recorder";
import ResultDialog, { type NextUp } from "./ResultDialog";
import type { Genre } from "./routes";
import type { Shared } from "./ShareButtons";
import SolvedStamp from "./SolvedStamp";
import type { Saved, TimedPlayState } from "./use-timed-play";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/** What a genre's player gets from the page, and what it reports. */
export interface BoardProps<Puzzle, Solution, Action> {
  puzzle: Puzzle;
  solution: Solution;
  /** Null for a puzzle that the genre's engine can't rate. */
  difficulty: Difficulty | null;
  onShowHowToPlay: () => void;
  /** Called when the board is complete. */
  onComplete: () => void;
  onAction: (action: Action) => void;
  onHintRequest: () => void;
}

/** What a genre brings to the pages of its puzzles. */
export interface PuzzleGenre<G extends Genre, Puzzle, Solution, Action> {
  genre: G;
  /**
   * Works out a puzzle's solution, which the API doesn't send, in the shape
   * it is stored in. Resolves to null if there isn't exactly one.
   */
  solve: (puzzle: Puzzle) => Promise<Solution | null>;
  /** The genre's player, set up for the page. */
  Board: ComponentType<BoardProps<Puzzle, Solution, Action>>;
  /** The genre's rules, in a dialog. */
  HowToPlay: ComponentType<{ genre: G; onClose: () => void }>;
}

/**
 * The player of a loaded puzzle, daily or of free play, under a line that names
 * it. The board is covered until Start, which starts the timer, and while the
 * play is paused. The result opens over the page (docs/design.md, 6.1 and 6.3).
 */
export default function TimedPlay<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
  S extends Saved,
>({
  genre,
  Board,
  HowToPlay,
  puzzle,
  solution,
  difficulty,
  play,
  name,
  date,
  earlier,
  intro,
  focusStart,
  earlierTimes,
  outcome,
  share,
  times,
  next,
  footer,
}: Omit<PuzzleGenre<G, Puzzle, Solution, Action>, "solve"> & {
  puzzle: Puzzle;
  solution: Solution;
  difficulty: Difficulty | null;
  play: TimedPlayState<Action, S>;
  /** What the line above the board calls the puzzle. */
  name: ReactNode;
  /** The date on the stamp. */
  date: string;
  /** The visitor's play from before this visit. */
  earlier: { timeMs: number } | undefined;
  /** What the dialog before Start says to those who have none. */
  intro: ReactNode;
  /** Whether Start takes the focus, for a puzzle that a form on the page asked for. */
  focusStart?: boolean;
  /** Everyone's times, which those who have one see before Start. */
  earlierTimes: ReactNode;
  /** What a play that was stored now means, such as for a streak. */
  outcome: string | null;
  /** What the player can share, once the play is stored. */
  share: readonly Shared[] | null;
  /** Everyone's times, once the play is stored. */
  times: ReactNode;
  /** Null until it is known. */
  next: NextUp | null;
  /** What comes under the player. */
  footer?: ReactNode;
}) {
  const t = useText();
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const { recorder, paused, finish, result } = play;

  // In front of the board before Start and while paused.
  const dialog =
    recorder === null ? (
      <StartDialog
        earlier={earlier}
        intro={intro}
        focusStart={focusStart}
        onStart={play.start}
        onShowHowToPlay={() => setShowHowToPlay(true)}
      />
    ) : paused ? (
      <>
        <p className="text-lg font-semibold">{t.daily.paused}</p>
        <p className={`mt-2 ${NOTE}`}>{t.daily.pausedText}</p>
      </>
    ) : null;

  const saved = finish?.saved ?? null;
  const meaning =
    saved?.status === "earlier"
      ? t.daily.earlier(formatTime(saved.play.timeMs))
      : outcome;

  return (
    <>
      {/* Lined up with the header of Skyscrapers' player, which has the same
          padding and width. guchopa's is as wide as its board. */}
      <div className="flex flex-col items-center px-5 pt-5 sm:px-8">
        <nav className="flex w-full max-w-md items-baseline justify-between gap-3 text-sm">
          <span>
            {name}
            {earlier && recorder === null && (
              <span className={SOLVED}> · ✓ {formatTime(earlier.timeMs)}</span>
            )}
          </span>
          {recorder && (
            <Clock
              recorder={recorder}
              running={!paused && finish === null}
              paused={paused}
            />
          )}
        </nav>
        {finish && result !== "later" && (
          <ResultNote
            timeMs={finish.completed.timeMs}
            saved={saved}
            error={finish.error}
            meaning={meaning}
            next={next}
            onRetry={play.retry}
            onShowResult={play.showResult}
          />
        )}
        {earlier && recorder === null && earlierTimes}
      </div>
      <CoveredBoard dialog={dialog}>
        <Board
          puzzle={puzzle}
          solution={solution}
          difficulty={difficulty}
          onShowHowToPlay={() => setShowHowToPlay(true)}
          {...play.reports}
        />
      </CoveredBoard>
      {footer}
      {/* The result covers the stamp, and has its own. */}
      {finish && result === "later" && <SolvedStamp date={date} />}
      {finish && result === "open" && (
        <ResultDialog
          date={date}
          timeMs={finish.completed.timeMs}
          outcome={
            finish.error ? (
              <NotSaved error={finish.error} onRetry={play.retry} />
            ) : saved ? (
              meaning
            ) : (
              t.daily.saving
            )
          }
          share={share}
          times={times}
          next={next}
          onClose={play.closeResult}
        />
      )}
      {showHowToPlay && (
        <HowToPlay genre={genre} onClose={() => setShowHowToPlay(false)} />
      )}
    </>
  );
}

/**
 * What the dialog says before Start: how many solved the puzzle, or the
 * visitor's own earlier time, and what the timer does.
 */
function StartDialog({
  earlier,
  intro,
  focusStart,
  onStart,
  onShowHowToPlay,
}: {
  earlier: { timeMs: number } | undefined;
  intro: ReactNode;
  focusStart: boolean | undefined;
  onStart: () => void;
  onShowHowToPlay: () => void;
}) {
  const t = useText();
  return (
    <>
      {earlier ? (
        <p className="mb-3">
          {t.daily.solvedBefore(formatTime(earlier.timeMs))}
        </p>
      ) : (
        intro
      )}
      <p className={NOTE}>{t.daily.timer}</p>
      <button
        type="button"
        autoFocus={focusStart}
        onClick={onStart}
        className="mt-5 cursor-pointer rounded-lg bg-blue-600 px-8 py-2 text-lg font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
      >
        {earlier ? t.daily.playAgain : t.daily.start}
      </button>
      <p className="mt-4 text-sm">
        <button
          type="button"
          onClick={onShowHowToPlay}
          className={`cursor-pointer ${LINK}`}
        >
          {t.common.howToPlay}
        </button>
      </p>
    </>
  );
}

/** The play's time, ticking each second while the timer runs. */
function Clock({
  recorder,
  running,
  paused,
}: {
  recorder: PlayRecorder<PlayerAction>;
  running: boolean;
  paused: boolean;
}) {
  const t = useText();
  const [, setTicks] = useState(0);
  useEffect(() => {
    if (!running) return;
    let timeout: ReturnType<typeof setTimeout>;
    const schedule = () => {
      // Just after the timer's next whole second.
      timeout = setTimeout(
        () => {
          setTicks((ticks) => ticks + 1);
          schedule();
        },
        1000 - (recorder.elapsed() % 1000) + 10,
      );
    };
    schedule();
    return () => clearTimeout(timeout);
  }, [recorder, running]);
  // The dialog says why the time stands still, so the clock only dims.
  const color = recorder.finished
    ? SOLVED
    : paused
      ? "text-gray-400 dark:text-slate-500"
      : "";
  return (
    <span
      className={`shrink-0 font-semibold tabular-nums ${color}`}
      role="timer"
      aria-label={paused ? t.daily.timePaused : t.daily.time}
    >
      {formatTime(recorder.elapsed())}
    </span>
  );
}

/** Free play has stored all it takes in a day (docs/design.md, 3.4). */
function isLimit(error: SubmitError): boolean {
  return error.code === "limit_reached";
}

/** Why a play wasn't saved, for the result's dialog. */
function NotSaved({
  error,
  onRetry,
}: {
  error: SubmitError;
  onRetry: () => void;
}) {
  const t = useText();
  if (isLimit(error)) return t.free.limit;
  return (
    <span className="text-red-700 dark:text-red-400">
      {t.daily.notSaved(error.message)}
      {t.common.sentenceGap}
      {error.retry && <Retry onRetry={onRetry} />}
    </span>
  );
}

function Retry({ onRetry }: { onRetry: () => void }) {
  return (
    <button
      type="button"
      onClick={onRetry}
      className={`cursor-pointer ${LINK}`}
    >
      {useText().daily.tryAgain}
    </button>
  );
}

/**
 * What stays of the result above the board once its dialog is closed: the
 * play's time, whether it was saved, what that means and what is next.
 */
function ResultNote({
  timeMs,
  saved,
  error,
  meaning,
  next,
  onRetry,
  onShowResult,
}: {
  timeMs: number;
  saved: Saved | null;
  error: SubmitError | null;
  meaning: string | null;
  next: NextUp | null;
  onRetry: () => void;
  onShowResult: () => void;
}) {
  const t = useText();
  const time = formatTime(timeMs);
  const failed = error !== null && !isLimit(error);

  let title = t.daily.solved(time);
  let text: ReactNode = null;
  if (failed) {
    title = t.daily.solvedUnsaved(time);
    text = t.daily.unsaved(error.message);
  } else if (error) {
    text = t.free.limit;
  } else if (saved) {
    if (saved.status === "stored") title = t.daily.solvedStored(time);
    text = meaning;
  } else {
    text = t.daily.saving;
  }
  const links = [
    failed && error.retry && <Retry onRetry={onRetry} />,
    saved && (
      <button
        type="button"
        onClick={onShowResult}
        className={`cursor-pointer ${LINK}`}
      >
        {t.leaderboard.heading}
      </button>
    ),
    next && next.href !== null && (
      <a href={next.href} className={LINK}>
        {next.text}
      </a>
    ),
  ].filter((link) => link);
  return (
    <p
      role="status"
      className={
        "mt-3 w-full max-w-md rounded-lg border p-3 text-sm " +
        (failed
          ? "border-red-600/40 bg-red-50 dark:border-red-400/40 dark:bg-red-950"
          : "border-green-600/40 bg-green-50 dark:border-green-400/40 dark:bg-green-950")
      }
    >
      <span className={`font-semibold ${failed ? "" : SOLVED}`}>{title}</span>
      {t.common.sentenceGap}
      {text}
      {t.common.sentenceGap}
      {next && next.href === null && next.text + t.common.sentenceGap}
      {links.map((link, i) => (
        <Fragment key={i}>
          {i > 0 && " · "}
          {link}
        </Fragment>
      ))}
    </p>
  );
}
