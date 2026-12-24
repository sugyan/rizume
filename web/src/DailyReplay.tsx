import { useMemo, type ComponentType } from "react";
import { tierName } from "./daily";
import { useText } from "./i18n/language";
import { PlayerIcon } from "./PlayerMark";
import { formatTime, playNotes } from "./plays";
import type { Replay } from "./replay/api";
import { viewAt, type Playback } from "./replay/playback";
import { AskReplays } from "./ReplayChoice";
import ReplayControls from "./ReplayControls";
import { dailyPath, dayPath, playerPath, type Genre } from "./routes";
import { useMe } from "./use-account";
import { useDaily } from "./use-daily";
import { useLook } from "./use-profiles";
import { useReplay, useReplayClock } from "./use-replay";
import { useSolution } from "./use-solution";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
/** Everything on the page but the board, which may be wider. */
const COLUMN = "w-full max-w-md";

/** Which play a page replays, from its path. */
export interface ReplayPageProps {
  date: string;
  tier: string;
  /** The play's id. */
  id: string;
}

/** What a genre's board gets from `DailyReplay`. */
export interface ReplayBoardProps<Puzzle, Solution, View> {
  puzzle: Puzzle;
  solution: Solution;
  /** What it shows. */
  view: View;
  /** Its accessible name. */
  label: string;
}

/** What a genre brings to its replays. */
interface GenreProps<Puzzle, Solution, View> {
  genre: Genre;
  /** Works out a puzzle's solution, as for `DailyPlay`. */
  solve: (puzzle: Puzzle) => Promise<Solution | null>;
  /** Plays a play's log back, or returns null if it can't. */
  playBack: (
    puzzle: Puzzle,
    solution: Solution,
    play: { log: unknown; timeMs: number },
  ) => Playback<View> | null;
  /** The genre's board, to look at only. */
  Board: ComponentType<ReplayBoardProps<Puzzle, Solution, View>>;
}

/**
 * The replay of a play of a daily puzzle, at
 * /{genre}/{date}/{tier}/replays/{id} (docs/design.md, 6.3): everything but
 * the genre's own board.
 */
export default function DailyReplay<Puzzle, Solution, View>({
  genre,
  date,
  tier,
  id,
  solve,
  ...genreProps
}: GenreProps<Puzzle, Solution, View> & ReplayPageProps) {
  const t = useText();
  const state = useReplay(id);
  const daily = useDaily(date);
  const puzzle =
    daily.status === "ok"
      ? daily.daily.puzzles.find((p) => p.genre === genre && p.tier === tier)
      : undefined;
  const solution = useSolution(puzzle?.puzzle as Puzzle | undefined, solve);

  const replay = state.status === "ok" ? state.replay : null;
  const isHere =
    replay === null ||
    (replay.play.genre === genre &&
      replay.play.date === date &&
      replay.play.tier === tier);
  if (state.status === "not-found" || !isHere) return <NoReplay />;

  const failed = [state, daily, solution].find(
    (loading) => loading.status === "error",
  );
  return (
    <main className="flex flex-col items-center px-5 pt-5 pb-10">
      {/* Players show their replays to each other, not to search engines. */}
      <meta name="robots" content="noindex" />
      <p className={`${COLUMN} text-sm`}>
        {t.genres[genre]} ·{" "}
        <a href={dayPath(genre, date)} className={LINK}>
          {date}
        </a>{" "}
        ·{" "}
        <a href={dailyPath(genre, date, tier)} className={LINK}>
          {puzzle === undefined
            ? tierName(tier, t)
            : t.daily.puzzle(tierName(tier, t), `${puzzle.n}×${puzzle.n}`)}
        </a>
      </p>
      {state.status === "unsolved" ? (
        <Locked puzzlePath={dailyPath(genre, date, tier)} />
      ) : failed !== undefined ? (
        <p className={`${COLUMN} mt-5`}>{t.replays.error(failed.message)}</p>
      ) : replay !== null && puzzle && solution.status === "ok" ? (
        <LoadedReplay
          {...genreProps}
          replay={replay}
          puzzle={puzzle.puzzle as Puzzle}
          solution={solution.solution}
        />
      ) : (
        <p className={`${COLUMN} mt-5`}>{t.replays.loading}</p>
      )}
    </main>
  );
}

/** A replay with its puzzle: who played, the board, and what leads on. */
function LoadedReplay<Puzzle, Solution, View>({
  replay,
  puzzle,
  solution,
  playBack,
  Board,
}: Pick<GenreProps<Puzzle, Solution, View>, "playBack" | "Board"> & {
  replay: Replay;
  puzzle: Puzzle;
  solution: Solution;
}) {
  const t = useText();
  const me = useMe();
  const { play, mine, solved, log } = replay;
  const playback = useMemo(
    () => playBack(puzzle, solution, { log, timeMs: play.timeMs }),
    [playBack, puzzle, solution, log, play],
  );
  const puzzlePath = dailyPath(play.genre, play.date, play.tier);
  return (
    <>
      <Who replay={replay} />
      {!solved && (
        <p
          className={`${COLUMN} mt-4 rounded-lg border border-amber-600/40 bg-amber-50 p-3 text-sm dark:border-amber-400/40 dark:bg-amber-400/10`}
        >
          {t.replays.unsolved(
            <a href={puzzlePath} className={LINK}>
              {t.replays.solveItFirst}
            </a>,
          )}
        </p>
      )}
      {playback === null ? (
        <p className={`${COLUMN} mt-5`}>{t.replays.broken}</p>
      ) : (
        <Screen
          playback={playback}
          // Those who still have to solve the puzzle start it themselves.
          autoplay={solved}
          puzzle={puzzle}
          solution={solution}
          Board={Board}
        />
      )}
      {solved && (
        <p className={`${COLUMN} mt-6 text-center text-sm`}>
          <a href={puzzlePath} className={LINK}>
            {t.leaderboard.heading}
          </a>
        </p>
      )}
      {mine && me.status === "ok" && (
        <div
          aria-live="polite"
          className={`${COLUMN} mt-6 border-t border-gray-200 pt-4 dark:border-slate-700`}
        >
          {me.me.showReplays === null ? (
            <AskReplays />
          ) : (
            <p className={NOTE}>
              {t.replays.whoCan(me.me.showReplays)}
              {t.common.sentenceGap}
              <a href="/settings" className={LINK}>
                {t.names.change}
              </a>
            </p>
          )}
        </div>
      )}
    </>
  );
}

/** The board and what runs it. */
function Screen<Puzzle, Solution, View>({
  playback,
  autoplay,
  puzzle,
  solution,
  Board,
}: {
  playback: Playback<View>;
  autoplay: boolean;
  puzzle: Puzzle;
  solution: Solution;
  Board: ComponentType<ReplayBoardProps<Puzzle, Solution, View>>;
}) {
  const t = useText();
  const clock = useReplayClock(playback, autoplay);
  const view = viewAt(playback, clock.at);
  // The clock moves with every frame that the browser draws, and the board only
  // with the moves.
  const board = useMemo(
    () => (
      <Board
        puzzle={puzzle}
        solution={solution}
        view={view}
        label={t.replays.board}
      />
    ),
    [Board, puzzle, solution, view, t],
  );
  return (
    <>
      <div className="solved-quietly mt-5 mb-4 flex w-full justify-center">
        {board}
      </div>
      <ReplayControls playback={playback} clock={clock} />
    </>
  );
}

/** Who played, and how: their time, and the help that they used. */
function Who({ replay: { play, player, mine } }: { replay: Replay }) {
  const t = useText();
  const { handle, icons } = useLook(player);
  const name = mine
    ? t.leaderboard.you
    : handle === null
      ? t.names.anonymous
      : `@${handle}`;
  const notes = playNotes(play, t);
  return (
    <div className={`${COLUMN} mt-4 flex items-center gap-3`}>
      <PlayerIcon
        icons={icons}
        id={player?.id ?? play.id}
        mine={mine}
        className="size-10 shrink-0"
      />
      <h1 className="min-w-0 flex-1">
        <span className={`block leading-tight ${NOTE}`}>
          {t.replays.heading}
        </span>{" "}
        <span className="block truncate text-lg leading-tight font-semibold">
          {!mine && player !== null ? (
            <a
              href={playerPath(player.id)}
              title={name}
              className="underline decoration-gray-300 underline-offset-4 hover:decoration-current dark:decoration-slate-600"
            >
              {name}
            </a>
          ) : (
            name
          )}
        </span>
      </h1>
      <p className="shrink-0 text-right">
        <span className="block text-lg leading-tight font-semibold tabular-nums">
          {formatTime(play.timeMs)}
        </span>
        {notes.length > 0 && (
          <span className={`block leading-tight ${NOTE}`}>
            {notes.join(" · ")}
          </span>
        )}
      </p>
    </div>
  );
}

/** For a visitor who still has to solve a puzzle of today. */
function Locked({ puzzlePath }: { puzzlePath: string }) {
  const t = useText();
  return (
    <div className={`${COLUMN} pt-10 text-center`}>
      <h1 className="text-2xl font-bold">{t.replays.heading}</h1>
      <p className="mt-3">{t.replays.locked}</p>
      <p className="mt-6">
        <a
          href={puzzlePath}
          className="inline-block rounded-lg bg-blue-600 px-8 py-2 text-lg font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          {t.replays.toPuzzle}
        </a>
      </p>
    </div>
  );
}

/**
 * For a play that doesn't exist. The Worker answers the same for one whose
 * player keeps their replays to themselves.
 */
function NoReplay() {
  const t = useText();
  return (
    <main className="mx-auto max-w-md px-5 pt-16 text-center">
      <meta name="robots" content="noindex" />
      <h1 className="text-2xl font-bold">{t.replays.notFound}</h1>
      <p className="mt-3">{t.replays.notFoundNote}</p>
      <p className="mt-3">
        <a href="/" className={LINK}>
          {t.notFound.home}
        </a>
      </p>
    </main>
  );
}
