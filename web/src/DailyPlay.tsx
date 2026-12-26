import { useCallback, useEffect, useState, type ComponentType } from "react";
import CoveredBoard from "./CoveredBoard";
import {
  genreName,
  nextPuzzle,
  tierName,
  type Daily,
  type DailyPuzzle,
} from "./daily";
import type { Dictionary } from "./i18n/en";
import { useText } from "./i18n/language";
import LeaderboardPanel, { SolvedBy } from "./LeaderboardPanel";
import {
  formatTime,
  playOf,
  submitPlay,
  type Play,
  type Submission,
  type SubmitResult,
} from "./plays";
import { encodeLog, type ActionCodes } from "./replay/log";
import { PlayRecorder, type PlayerAction } from "./replay/recorder";
import ResultDialog from "./ResultDialog";
import { dailyPath, dayPath, type Genre } from "./routes";
import Stamp from "./Stamp";
import { useDaily } from "./use-daily";
import { useLeaderboard, type LeaderboardState } from "./use-leaderboard";
import { usePageActive } from "./use-page-active";
import { useMyDay } from "./use-plays";
import { useSolution } from "./use-solution";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/**
 * How long the finished board shows before the result: first on its own, and
 * then with the stamp on it (`--animate-stamp` in index.css).
 */
const RESULT_DELAY_MS = 1500;

/** What a genre's player gets from `DailyPlay`, and what it reports. */
export interface DailyBoardProps<Puzzle, Solution, Action> {
  puzzle: Puzzle;
  solution: Solution;
  difficulty: DailyPuzzle["difficulty"];
  onShowHowToPlay: () => void;
  /** Called when the board is complete. */
  onComplete: () => void;
  onAction: (action: Action) => void;
  onHintRequest: () => void;
}

/** What a genre brings to its daily puzzles. */
interface GenreProps<Puzzle, Solution, Action> {
  genre: Genre;
  /**
   * Works out a puzzle's solution, which the API doesn't send, in the shape
   * it is stored in. Resolves to null if there isn't exactly one.
   */
  solve: (puzzle: Puzzle) => Promise<Solution | null>;
  /** The codes of the genre's actions in the move log. */
  codes: ActionCodes<Action>;
  /** The genre's player, set up for a daily puzzle. */
  Board: ComponentType<DailyBoardProps<Puzzle, Solution, Action>>;
  /** The genre's rules, in a dialog. */
  HowToPlay: ComponentType<{ onClose: () => void }>;
}

/**
 * One daily puzzle, at /{genre}/{date}/{tier}: everything but the genre's own
 * player.
 */
export default function DailyPlay<
  Puzzle,
  Solution,
  Action extends PlayerAction,
>({
  date,
  tier,
  ...genreProps
}: GenreProps<Puzzle, Solution, Action> & { date: string; tier: string }) {
  const { genre, solve } = genreProps;
  const t = useText();
  const state = useDaily(date);
  const puzzle =
    state.status === "ok"
      ? state.daily.puzzles.find((p) => p.genre === genre && p.tier === tier)
      : undefined;
  const solution = useSolution(puzzle?.puzzle as Puzzle | undefined, solve);

  if (state.status === "ok" && puzzle && solution.status === "ok") {
    return (
      <DailyPlayer
        {...genreProps}
        daily={state.daily}
        puzzle={puzzle}
        solution={solution.solution}
      />
    );
  }
  return (
    <main className="mx-auto max-w-md px-5 pt-10">
      {(state.status === "loading" ||
        (puzzle && solution.status === "solving")) && <p>{t.daily.loading}</p>}
      {puzzle && solution.status === "error" && (
        <p>{t.daily.error(solution.message)}</p>
      )}
      {state.status === "ok" && !puzzle && (
        <p>
          {t.daily.noTier(tierName(tier, t), date)}
          {t.common.sentenceGap}
          <a href={dayPath(genre, date)} className={LINK}>
            {t.daily.thisDay}
          </a>
        </p>
      )}
      {state.status === "not-published" && (
        <p>
          {t.daily.notOut}
          {t.common.sentenceGap}
          <a href={`/${genre}`} className={LINK}>
            {t.common.todaysPuzzles}
          </a>
        </p>
      )}
      {state.status === "not-found" && <p>{t.daily.notFound}</p>}
      {state.status === "error" && <p>{t.daily.error(state.message)}</p>}
    </main>
  );
}

/** Where a completed play's submission stands. */
type Save = { status: "saving" } | SubmitResult;

/** A play completed on this visit. */
export interface Finish {
  timeMs: number;
  /** Completed before the puzzle's date ended. */
  onDate: boolean;
  submission: Submission;
  save: Save;
}

/**
 * The player for a loaded daily puzzle, under a link back to its day. The
 * board is covered until Start, which starts the timer, and while the page
 * is hidden or has lost focus, which pauses it (docs/design.md, 6.1).
 */
function DailyPlayer<Puzzle, Solution, Action extends PlayerAction>({
  codes,
  Board,
  HowToPlay,
  daily,
  puzzle,
  solution,
}: GenreProps<Puzzle, Solution, Action> & {
  daily: Daily;
  puzzle: DailyPuzzle;
  solution: Solution;
}) {
  const t = useText();
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  // The visitor's plays of this day's puzzles, from before this visit.
  const myDay = useMyDay(daily.date);
  const earlierPlays = myDay.status === "ok" ? myDay.myDay.plays : [];
  const earlier = playOf(earlierPlays, puzzle.genre, puzzle.tier);

  // The play on this visit, from Start.
  const [recorder, setRecorder] = useState<PlayRecorder<Action> | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const active = usePageActive();
  const paused = recorder !== null && finish === null && !active;
  useEffect(() => {
    if (recorder === null) return;
    if (active) recorder.resume();
    else recorder.pause();
  }, [recorder, active]);

  const start = () => {
    setRecorder(new PlayRecorder(() => performance.now()));
    // "Play again" is below everyone's times, which leave the page now.
    window.scrollTo(0, 0);
  };

  const handleAction = useCallback(
    (action: Action) => recorder?.record({ kind: "action", action }),
    [recorder],
  );
  const handleHintRequest = useCallback(
    () => recorder?.record({ kind: "hint" }),
    [recorder],
  );

  // Sends a completed play, and again when the player tries again.
  const save = useCallback((submission: Submission) => {
    const settle = (state: Save) =>
      setFinish((current) =>
        current?.submission === submission
          ? { ...current, save: state }
          : current,
      );
    settle({ status: "saving" });
    submitPlay(submission).then(settle, (error: unknown) =>
      settle({
        status: "error",
        code: null,
        message: error instanceof Error ? error.message : String(error),
        retry: true,
      }),
    );
  }, []);

  // The play once it is stored, and everyone's, with it.
  const saved =
    finish?.save.status === "stored" || finish?.save.status === "earlier"
      ? finish.save.play
      : undefined;
  const leaderboard = useLeaderboard(
    puzzle.genre,
    daily.date,
    puzzle.tier,
    saved?.id ?? null,
  );

  // Only the first completion counts: undoing a value and completing the
  // board again changes nothing.
  const handleComplete = useCallback(() => {
    if (recorder === null || recorder.finished) return;
    const { timeMs, events } = recorder.finish();
    const submission: Submission = {
      date: daily.date,
      genre: puzzle.genre,
      tier: puzzle.tier,
      timeMs,
      hintsUsed: recorder.hintsUsed,
      checksUsed: recorder.checksUsed,
      // The board is complete, so it is the solution.
      finalBoard: solution,
      log: encodeLog(events, codes),
    };
    setFinish({
      timeMs,
      onDate: Date.now() < daily.endsAt,
      submission,
      save: { status: "saving" },
    });
    save(submission);
  }, [recorder, daily, puzzle, solution, codes, save]);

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
  const next =
    finish && saved
      ? nextUp(daily, puzzle, [...earlierPlays, saved], finish.onDate, t)
      : null;

  // In front of the board before Start and while paused.
  const dialog =
    recorder === null ? (
      <StartDialog
        earlier={earlier}
        // Empty until it is known that the visitor didn't solve it.
        solvedBy={myDay.status === "loading" ? myDay : leaderboard}
        onStart={start}
        onShowHowToPlay={() => setShowHowToPlay(true)}
      />
    ) : paused ? (
      <>
        <p className="text-lg font-semibold">{t.daily.paused}</p>
        <p className={`mt-2 ${NOTE}`}>{t.daily.pausedText}</p>
      </>
    ) : null;

  return (
    <>
      {/* Lined up with the header of Skyscrapers' player, which has the same
          padding and width. guchopa's is as wide as its board. */}
      <div className="flex flex-col items-center px-5 pt-5 sm:px-8">
        <nav className="flex w-full max-w-md items-baseline justify-between gap-3 text-sm">
          <span>
            <a href={dayPath(puzzle.genre, daily.date)} className={LINK}>
              {daily.date}
            </a>{" "}
            ·{" "}
            {t.daily.puzzle(
              tierName(puzzle.tier, t),
              `${puzzle.n}×${puzzle.n}`,
            )}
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
            finish={finish}
            next={next}
            onRetry={() => save(finish.submission)}
            onShowResult={() => setResult("open")}
          />
        )}
        {earlier && recorder === null && (
          <LeaderboardPanel state={leaderboard} mine={earlier} />
        )}
      </div>
      <div className="solved-quietly">
        <CoveredBoard dialog={dialog}>
          <Board
            puzzle={puzzle.puzzle as Puzzle}
            solution={solution}
            difficulty={puzzle.difficulty}
            onShowHowToPlay={() => setShowHowToPlay(true)}
            onComplete={handleComplete}
            onAction={handleAction}
            onHintRequest={handleHintRequest}
          />
        </CoveredBoard>
      </div>
      {/* The site stamps the solved puzzle, the same way in every genre
          (docs/design.md, 6.3): in the middle of the window, over the player
          and not as a part of it. The result covers it, and has its own. */}
      {finished && result === "later" && (
        <Stamp
          date={daily.date}
          className="pointer-events-none fixed top-2/5 left-1/2 z-20 w-[clamp(9.5rem,40vmin,13rem)] -translate-1/2 -rotate-8 animate-stamp rounded-full bg-white/70 text-seal-500 motion-reduce:[animation-duration:0s] dark:bg-slate-900/70 dark:text-seal-400"
        />
      )}
      {finish && result === "open" && (
        <ResultDialog
          date={daily.date}
          finish={finish}
          leaderboard={
            saved && (
              <LeaderboardPanel
                state={leaderboard}
                mine={saved}
                framed={false}
              />
            )
          }
          next={next}
          onRetry={() => save(finish.submission)}
          onClose={() => setResult("closed")}
        />
      )}
      {showHowToPlay && <HowToPlay onClose={() => setShowHowToPlay(false)} />}
    </>
  );
}

/**
 * What the dialog says before Start: how many solved the puzzle, or the
 * visitor's own earlier time, and what the timer does.
 */
function StartDialog({
  earlier,
  solvedBy,
  onStart,
  onShowHowToPlay,
}: {
  /** The visitor's play from before this visit. */
  earlier: Play | undefined;
  solvedBy: LeaderboardState;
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
        <SolvedBy state={solvedBy} />
      )}
      <p className={NOTE}>{t.daily.timer}</p>
      <button
        type="button"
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

/** What comes after a saved play. */
export interface NextUp {
  /** Such as "Next: Advanced", or that the day has no more puzzles. */
  text: string;
  /** The next puzzle's page. Null when there is none. */
  href: string | null;
}

/** The day's next unsolved puzzle, whose genre it names when that changes. */
function nextUp(
  daily: Daily,
  puzzle: DailyPuzzle,
  solved: readonly Play[],
  onDate: boolean,
  t: Dictionary,
): NextUp {
  const next = nextPuzzle(puzzle.genre, daily, solved);
  if (next === undefined) {
    return { text: onDate ? t.daily.allToday : t.daily.allThisDay, href: null };
  }
  return {
    text: t.daily.next(
      tierName(next.tier, t),
      next.genre === puzzle.genre ? null : genreName(next.genre, t),
    ),
    href: dailyPath(next.genre, daily.date, next.tier),
  };
}

/**
 * What stays of the result above the board once its dialog is closed: the
 * play's time, whether it was saved, the streak it keeps and what is next.
 */
function ResultNote({
  finish,
  next,
  onRetry,
  onShowResult,
}: {
  finish: Finish;
  /** Null until the play is saved. */
  next: NextUp | null;
  onRetry: () => void;
  onShowResult: () => void;
}) {
  const t = useText();
  const { timeMs, save } = finish;
  const time = formatTime(timeMs);
  const box =
    "mt-3 w-full max-w-md rounded-lg border p-3 text-sm " +
    (save.status === "error"
      ? "border-red-600/40 bg-red-50 dark:border-red-400/40 dark:bg-red-950"
      : "border-green-600/40 bg-green-50 dark:border-green-400/40 dark:bg-green-950");

  if (save.status === "saving") {
    return (
      <p role="status" className={box}>
        <span className={`font-semibold ${SOLVED}`}>
          {t.daily.solved(time)}
        </span>
        {t.common.sentenceGap}
        {t.daily.saving}
      </p>
    );
  }
  if (save.status === "error") {
    return (
      <p role="status" className={box}>
        <span className="font-semibold">{t.daily.solvedUnsaved(time)}</span>
        {t.common.sentenceGap}
        {t.daily.unsaved(save.message)}
        {t.common.sentenceGap}
        {save.retry && (
          <button
            type="button"
            onClick={onRetry}
            className={`cursor-pointer ${LINK}`}
          >
            {t.daily.tryAgain}
          </button>
        )}
      </p>
    );
  }

  return (
    <p role="status" className={box}>
      {save.status === "stored" ? (
        <>
          <span className={`font-semibold ${SOLVED}`}>
            {t.daily.solvedStored(time)}
          </span>
          {t.common.sentenceGap}
          {save.play.official ? t.daily.streak(save.streak) : t.daily.late}
        </>
      ) : (
        <>
          <span className={`font-semibold ${SOLVED}`}>
            {t.daily.solved(time)}
          </span>
          {t.common.sentenceGap}
          {t.daily.earlier(formatTime(save.play.timeMs))}
        </>
      )}
      {t.common.sentenceGap}
      {next && next.href === null && next.text + t.common.sentenceGap}
      <button
        type="button"
        onClick={onShowResult}
        className={`cursor-pointer ${LINK}`}
      >
        {t.leaderboard.heading}
      </button>
      {next && next.href !== null && (
        <>
          {" · "}
          <a href={next.href} className={LINK}>
            {next.text}
          </a>
        </>
      )}
    </p>
  );
}
