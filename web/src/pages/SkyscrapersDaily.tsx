import { Activity, useCallback, useEffect, useMemo, useState } from "react";
import {
  convertPuzzleResult,
  HowToPlayModal,
  Player,
  type GameAction,
  type PuzzleResult,
} from "skyscrapers-player";
import {
  skyscrapersPuzzles,
  tierName,
  type Daily,
  type DailyPuzzle,
} from "../daily";
import { WasmEngine } from "../engine/skyscrapers";
import { useText } from "../i18n/language";
import LeaderboardPanel, { SolvedBy } from "../LeaderboardPanel";
import {
  formatTime,
  playOf,
  submitPlay,
  type Play,
  type Submission,
  type SubmitResult,
} from "../plays";
import { encodeLog } from "../replay/log";
import { PlayRecorder } from "../replay/recorder";
import { skyscrapersCodes } from "../replay/skyscrapers";
import { dailyPath, dayPath } from "../routes";
import { useDaily } from "../use-daily";
import { useLeaderboard } from "../use-leaderboard";
import { usePageActive } from "../use-page-active";
import { useMyDay } from "../use-plays";
import { useSolution } from "../use-solution";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";
/** A panel in the board's place, before Start and while paused. */
const PANEL =
  "w-full max-w-md rounded-lg border border-gray-300 p-6 text-center dark:border-slate-600";

/** One daily Skyscrapers puzzle, at /skyscrapers/{date}/{tier}. */
export default function SkyscrapersDaily({
  date,
  tier,
}: {
  date: string;
  tier: string;
}) {
  const t = useText();
  const state = useDaily(date);
  const puzzle =
    state.status === "ok"
      ? state.daily.puzzles.find(
          (p) => p.genre === "skyscrapers" && p.tier === tier,
        )
      : undefined;
  // The API doesn't send the solution, so the engine works it out.
  const solution = useSolution(puzzle?.puzzle);

  if (state.status === "ok" && puzzle && solution.status === "ok") {
    return (
      <DailyPlayer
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
          {t.daily.noTier(tierName(tier, t), date)}{" "}
          <a href={dayPath(date)} className={LINK}>
            {t.daily.thisDay}
          </a>
        </p>
      )}
      {state.status === "not-published" && (
        <p>
          {t.daily.notOut}{" "}
          <a href="/skyscrapers" className={LINK}>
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
interface Finish {
  timeMs: number;
  /** Completed before the puzzle's date ended. */
  onDate: boolean;
  submission: Submission;
  save: Save;
}

/**
 * The player for a loaded daily puzzle, under a link back to its day. The
 * board stays hidden until Start, which starts the timer, and while the page
 * is hidden or has lost focus, which pauses it (docs/design.md, 6.1).
 */
function DailyPlayer({
  daily,
  puzzle,
  solution,
}: {
  daily: Daily;
  puzzle: DailyPuzzle;
  solution: PuzzleResult["solution"];
}) {
  const t = useText();
  // The engine only gives hints here: the puzzle comes from the API.
  const engine = useMemo(() => new WasmEngine(), []);
  const game = useMemo(
    () =>
      convertPuzzleResult({
        puzzle: puzzle.puzzle,
        solution,
        difficulty: puzzle.difficulty,
      }),
    [puzzle, solution],
  );
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  // The visitor's plays of this day's puzzles, from before this visit.
  const myDay = useMyDay(daily.date);
  const earlierPlays = myDay.status === "ok" ? myDay.myDay.plays : [];
  const earlier = playOf(earlierPlays, puzzle.genre, puzzle.tier);

  // The play on this visit, from Start.
  const [recorder, setRecorder] = useState<PlayRecorder<GameAction> | null>(
    null,
  );
  const [finish, setFinish] = useState<Finish | null>(null);
  const active = usePageActive();
  const paused = recorder !== null && finish === null && !active;
  useEffect(() => {
    if (recorder === null) return;
    if (active) recorder.resume();
    else recorder.pause();
  }, [recorder, active]);

  const handleAction = useCallback(
    (action: GameAction) => recorder?.record({ kind: "action", action }),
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

  // The visitor's stored play of the puzzle, and everyone's, with it.
  const saved =
    finish?.save.status === "stored" || finish?.save.status === "earlier"
      ? finish.save.play
      : undefined;
  const mine = saved ?? earlier;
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
      // The board is complete, so it is the solution, in its stored shape.
      finalBoard: { n: solution.n, cells: solution.cells },
      log: encodeLog(events, skyscrapersCodes),
    };
    setFinish({
      timeMs,
      onDate: Date.now() < daily.endsAt,
      submission,
      save: { status: "saving" },
    });
    save(submission);
  }, [recorder, daily, puzzle, solution, save]);

  // The result and everyone's times come above the board, where a player who
  // scrolled down to the number pad wouldn't see them.
  const finished = finish !== null;
  useEffect(() => {
    if (!finished) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }, [finished]);

  return (
    <>
      {/* Lined up with the player's header, which has the same padding and
          width. */}
      <div className="flex flex-col items-center px-5 pt-5 sm:px-8">
        <nav className="flex w-full max-w-md items-baseline justify-between gap-3 text-sm">
          <span>
            <a href={dayPath(daily.date)} className={LINK}>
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
        {finish && (
          <ResultNote
            daily={daily}
            puzzle={puzzle}
            finish={finish}
            earlierPlays={earlierPlays}
            onRetry={() => save(finish.submission)}
          />
        )}
        {mine && (recorder === null || saved) && (
          <LeaderboardPanel state={leaderboard} mine={mine} />
        )}
      </div>
      {recorder === null ? (
        <div className="flex flex-col items-center p-5 sm:p-8">
          <div className={PANEL}>
            {earlier ? (
              <p className="mb-3">
                {t.daily.solvedBefore(formatTime(earlier.timeMs))}
              </p>
            ) : (
              // Empty until it is known that the visitor didn't solve it.
              <SolvedBy
                state={myDay.status === "loading" ? myDay : leaderboard}
              />
            )}
            <p className={NOTE}>{t.daily.timer}</p>
            <button
              type="button"
              onClick={() =>
                setRecorder(new PlayRecorder(() => performance.now()))
              }
              className="mt-5 cursor-pointer rounded-lg bg-blue-600 px-8 py-2 text-lg font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {earlier ? t.daily.playAgain : t.daily.start}
            </button>
            <p className="mt-4 text-sm">
              <button
                type="button"
                onClick={() => setShowHowToPlay(true)}
                className={`cursor-pointer ${LINK}`}
              >
                {t.common.howToPlay}
              </button>
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Hidden, the player keeps its board but drops its keyboard
              shortcuts, so no key reaches the board while paused. */}
          <Activity mode={paused ? "hidden" : "visible"}>
            <Player
              puzzle={game.puzzle}
              solution={game.solution}
              engine={engine}
              difficulty={game.difficulty}
              onShowHowToPlay={() => setShowHowToPlay(true)}
              onComplete={handleComplete}
              onAction={handleAction}
              onHintRequest={handleHintRequest}
            />
          </Activity>
          {paused && (
            <div className="flex flex-col items-center p-5 sm:p-8">
              <div className={PANEL}>
                <p className="text-lg font-semibold">{t.daily.paused}</p>
                <p className={`mt-2 ${NOTE}`}>{t.daily.pausedText}</p>
              </div>
            </div>
          )}
        </>
      )}
      {showHowToPlay && (
        <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
      )}
    </>
  );
}

/** The play's time, ticking each second while the timer runs. */
function Clock({
  recorder,
  running,
  paused,
}: {
  recorder: PlayRecorder<GameAction>;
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
  // The paused panel says why the time stands still, so the clock only
  // dims.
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

/**
 * What a play completed on this visit did: its time, whether it was saved,
 * the streak it keeps, and the day's next unsolved puzzle.
 */
function ResultNote({
  daily,
  puzzle,
  finish,
  earlierPlays,
  onRetry,
}: {
  daily: Daily;
  puzzle: DailyPuzzle;
  finish: Finish;
  /** The visitor's plays of the day from before this visit. */
  earlierPlays: readonly Play[];
  onRetry: () => void;
}) {
  const t = useText();
  const { timeMs, onDate, save } = finish;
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
        </span>{" "}
        {t.daily.saving}
      </p>
    );
  }
  if (save.status === "error") {
    return (
      <p role="status" className={box}>
        <span className="font-semibold">{t.daily.solvedUnsaved(time)}</span>{" "}
        {t.daily.unsaved(save.message)}{" "}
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

  const { play, streak } = save;
  const solved = new Set(
    [...earlierPlays, play]
      .filter((p) => p.genre === puzzle.genre)
      .map((p) => p.tier),
  );
  const next = skyscrapersPuzzles(daily).find((p) => !solved.has(p.tier));
  return (
    <p role="status" className={box}>
      {save.status === "stored" ? (
        <>
          <span className={`font-semibold ${SOLVED}`}>
            {t.daily.solvedStored(time)}
          </span>{" "}
          {play.official ? t.daily.streak(streak) : t.daily.late}
        </>
      ) : (
        <>
          <span className={`font-semibold ${SOLVED}`}>
            {t.daily.solved(time)}
          </span>{" "}
          {t.daily.earlier(formatTime(play.timeMs))}
        </>
      )}{" "}
      {next ? (
        <a href={dailyPath(daily.date, next.tier)} className={LINK}>
          {t.daily.next(tierName(next.tier, t))}
        </a>
      ) : onDate ? (
        t.daily.allToday
      ) : (
        t.daily.allThisDay
      )}
    </p>
  );
}
