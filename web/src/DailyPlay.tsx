import { useCallback } from "react";
import {
  genreName,
  nextPuzzle,
  puzzlesOf,
  tierName,
  type Daily,
  type DailyPuzzle,
} from "./daily";
import type { Dictionary } from "./i18n/en";
import { useText } from "./i18n/language";
import { dailyLeaderboard, usualTime } from "./leaderboard";
import LeaderboardPanel, { SolvedBy } from "./LeaderboardPanel";
import { playOf, submitPlay, type Play } from "./plays";
import { encodeLog, type ActionCodes } from "./replay/log";
import type { PlayerAction } from "./replay/recorder";
import type { NextUp } from "./ResultDialog";
import { dailyPath, dayPath, replayPath, type Genre } from "./routes";
import { dayText, playText } from "./share-text";
import type { Shared } from "./ShareButtons";
import TimedPlay, { type PuzzleGenre } from "./TimedPlay";
import { useDaily } from "./use-daily";
import { useLeaderboard, type LeaderboardState } from "./use-leaderboard";
import { useMyDay, useMyPlays } from "./use-plays";
import { useSolution } from "./use-solution";
import { useTimedPlay, type Completed } from "./use-timed-play";
import { recordStart } from "./visits";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";

/** What a genre brings to its daily puzzles. */
interface DailyGenre<
  G extends Genre,
  Puzzle,
  Solution,
  Action,
> extends PuzzleGenre<G, Puzzle, Solution, Action> {
  /** The codes of the genre's actions in the move log. */
  codes: ActionCodes<Action>;
}

/**
 * One daily puzzle, at /{genre}/{date}/{tier}: everything but the genre's own
 * player.
 */
export default function DailyPlay<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
>({
  date,
  tier,
  ...genreProps
}: DailyGenre<G, Puzzle, Solution, Action> & { date: string; tier: string }) {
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

/** The player for a loaded daily puzzle, under a link back to its day. */
function DailyPlayer<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
>({
  codes,
  daily,
  puzzle,
  solution,
  ...genreProps
}: DailyGenre<G, Puzzle, Solution, Action> & {
  daily: Daily;
  puzzle: DailyPuzzle;
  solution: Solution;
}) {
  const t = useText();
  const { date } = daily;
  const { genre, tier } = puzzle;

  // The visitor's plays of this day's puzzles, from before this visit.
  const myDay = useMyDay(date);
  const earlierPlays = myDay.status === "ok" ? myDay.myDay.plays : [];
  const earlier = playOf(earlierPlays, genre, tier);

  const submit = useCallback(
    ({ events, ...completed }: Completed<Action>) =>
      submitPlay({
        date,
        genre,
        tier,
        ...completed,
        // The board is complete, so it is the solution.
        finalBoard: solution,
        log: encodeLog(events, codes),
      }),
    [date, genre, tier, solution, codes],
  );
  const play = useTimedPlay(submit, () => recordStart(date, genre, tier));

  // The play once it is stored, and everyone's, with it.
  const saved = play.finish?.saved ?? null;
  const onDate = play.finish !== null && play.finish.at < daily.endsAt;
  const leaderboard = useLeaderboard(
    dailyLeaderboard(genre, date, tier),
    saved && saved.play.id,
  );

  return (
    <TimedPlay
      {...genreProps}
      puzzle={puzzle.puzzle as Puzzle}
      solution={solution}
      difficulty={puzzle.difficulty}
      play={play}
      name={
        <>
          <a href={dayPath(genre, date)} className={LINK}>
            {date}
          </a>{" "}
          · {t.daily.puzzle(tierName(tier, t), `${puzzle.n}×${puzzle.n}`)}
        </>
      }
      date={date}
      earlier={earlier}
      intro={
        // Empty until it is known that the visitor didn't solve it.
        <SolvedBy state={myDay.status === "loading" ? myDay : leaderboard} />
      }
      earlierTimes={
        earlier && <DailyLeaderboard state={leaderboard} mine={earlier} />
      }
      outcome={
        saved &&
        (saved.play.official ? t.daily.streak(saved.streak) : t.daily.late)
      }
      share={
        saved &&
        sharedTexts(
          daily,
          saved.play,
          earlierPlays,
          // The streak is today's, which past puzzles aren't part of.
          onDate && saved.play.official ? saved.streak : 0,
          t,
        )
      }
      times={
        saved && (
          <DailyLeaderboard
            state={leaderboard}
            mine={saved.play}
            framed={false}
          />
        )
      }
      next={
        saved && nextUp(daily, puzzle, [...earlierPlays, saved.play], onDate, t)
      }
    />
  );
}

/**
 * Everyone's times of a daily puzzle, with the player's usual one, and links to
 * the replays.
 */
function DailyLeaderboard({
  state,
  mine,
  framed,
}: {
  state: LeaderboardState;
  mine: Play;
  framed?: boolean;
}) {
  const myPlays = useMyPlays();
  return (
    <LeaderboardPanel
      state={myPlays.status === "loading" ? myPlays : state}
      mine={mine}
      daily={{
        usualMs:
          myPlays.status === "ok"
            ? usualTime(myPlays.myPlays.plays, mine)
            : null,
        replayOf: (id) => replayPath({ ...mine, id }),
      }}
      framed={framed}
    />
  );
}

/**
 * What a player can share of a play of `daily`: its result, and the day's of
 * its genre once they have solved all of them. `others` has their other plays.
 */
function sharedTexts(
  daily: Daily,
  play: Play,
  others: readonly Play[],
  streak: number,
  t: Dictionary,
): Shared[] {
  const { origin } = window.location;
  const puzzles = puzzlesOf(play.genre, daily);
  const plays = puzzles.flatMap(
    ({ genre, tier }) => playOf([play, ...others], genre, tier) ?? [],
  );
  const result = {
    label: t.share.result,
    text: playText(play, streak, origin, t),
  };
  if (plays.length < puzzles.length) return [result];
  return [
    result,
    {
      label: t.share.all(puzzles.length),
      text: dayText(plays, streak, origin, t),
    },
  ];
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
