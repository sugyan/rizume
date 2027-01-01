import { useCallback, useEffect, useState, type ReactNode } from "react";
import { randomSeed } from "../../players/shared/seed";
import { siteDate } from "../daily";
import { usePlayerText, useText } from "../i18n/language";
import { freeLeaderboard } from "../leaderboard";
import LeaderboardPanel, { SolvedBy } from "../LeaderboardPanel";
import type { PlayerAction } from "../replay/recorder";
import { freePlayPath, puzzlePath, type Genre } from "../routes";
import { freePlayText } from "../share-text";
import TimedPlay, { type PuzzleGenre } from "../TimedPlay";
import { useLeaderboard } from "../use-leaderboard";
import { useTimedPlay, type Completed } from "../use-timed-play";
import {
  fetchNext,
  submitFreePlay,
  submitNewPuzzle,
  type FreePlay,
} from "./api";
import { searchFor, type Kind } from "./kind";
import { showStored } from "./use-entry";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";

/**
 * The player of a puzzle of free play. Completing a new one stores it, and gives
 * it an address of its own (docs/design.md, 3.4).
 */
export default function FreePlayer<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
>({
  genre,
  Board,
  HowToPlay,
  kind,
  puzzle,
  solution,
  stored,
  asked,
  ...newPuzzle
}: Omit<PuzzleGenre<G, Puzzle, Solution, Action>, "solve"> & {
  /** That of the puzzle. */
  kind: Kind;
  puzzle: Puzzle;
  solution: Solution;
  /** The puzzle's id, and the visitor's play of it. Null for a new puzzle. */
  stored: { id: string; play: FreePlay | null } | null;
  /** What the visitor asked for, and gets next as well. */
  asked: Kind;
  // For a new puzzle, as `TimedPlay` has them.
  intro?: ReactNode;
  focusStart?: boolean;
  footer?: ReactNode;
}) {
  const t = useText();
  const words = useWords(kind);
  const [today] = useState(() => siteDate(Date.now()));

  const storedId = stored && stored.id;
  const submit = useCallback(
    async ({ timeMs, hintsUsed, checksUsed }: Completed<Action>) => {
      // The board is complete, so it is the solution.
      const play = { timeMs, hintsUsed, checksUsed, finalBoard: solution };
      if (storedId !== null) return submitFreePlay(storedId, play);
      const answer = await submitNewPuzzle({ genre, ...kind, puzzle }, play);
      if (answer.status !== "error") showStored(genre, answer.id);
      return answer;
    },
    [genre, kind, puzzle, solution, storedId],
  );
  const play = useTimedPlay(submit);

  const saved = play.finish?.saved ?? null;
  const id = storedId ?? (saved && saved.id);
  const leaderboard = useLeaderboard(
    id && freeLeaderboard(id),
    saved && saved.play.id,
  );
  const next = useNext(play.finish !== null, genre, asked, storedId);
  const times = (mine: FreePlay, framed: boolean) => (
    <LeaderboardPanel
      state={leaderboard}
      mine={{ ...mine, official: true }}
      framed={framed}
    />
  );

  const earlier = stored?.play ?? undefined;
  return (
    <TimedPlay
      genre={genre}
      Board={Board}
      HowToPlay={HowToPlay}
      puzzle={puzzle}
      solution={solution}
      difficulty={kind.difficulty}
      play={play}
      name={
        <>
          <a href={freePlayPath(genre)} className={LINK}>
            {t.common.freePlay}
          </a>{" "}
          · {words.join(" · ")}
        </>
      }
      date={today}
      earlier={earlier}
      intro={<SolvedBy state={leaderboard} />}
      earlierTimes={earlier && times(earlier, true)}
      outcome={stored ? t.free.saved : t.free.savedNew}
      share={
        saved && [
          {
            label: t.share.result,
            text: freePlayText(
              `${t.genres[genre]} ${words.join(" ")}`,
              saved.play,
              window.location.origin + puzzlePath(genre, saved.id),
              t,
            ),
          },
        ]
      }
      times={saved && times(saved.play, false)}
      next={next === null ? null : { text: t.free.next, href: next }}
      {...newPuzzle}
    />
  );
}

/**
 * What a page calls a kind of puzzle, such as 8×8 and Expert. Most puzzles of
 * guchopa have mixed clues, which go without saying.
 */
function useWords({ n, style, difficulty }: Kind): string[] {
  const t = useText();
  const { styleName } = usePlayerText("guchopa").messages.app;
  return [
    `${n}×${n}`,
    ...(style && style !== "mixed" ? [styleName[style]] : []),
    ...(difficulty ? [t.difficulties[difficulty]] : []),
  ];
}

/**
 * The address of the next puzzle of the kind `asked`: a stored one other than
 * `not`, or else a new one. Null until the play is `over` and the Worker has
 * answered.
 */
function useNext(
  over: boolean,
  genre: Genre,
  asked: Kind,
  not: string | null,
): string | null {
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    if (!over) return;
    const controller = new AbortController();
    fetchNext(genre, asked, not, controller.signal)
      .catch(() => null)
      .then((id) => {
        if (controller.signal.aborted) return;
        setNext(
          id === null
            ? freePlayPath(genre) +
                searchFor(genre, { kind: asked, seed: randomSeed() })
            : puzzlePath(genre, id),
        );
      });
    return () => controller.abort();
  }, [over, genre, asked, not]);
  return next;
}
