import { useEffect, useMemo, useState } from "react";
import { useText } from "../i18n/language";
import type { PlayerAction } from "../replay/recorder";
import type { Genre } from "../routes";
import type { PuzzleGenre } from "../TimedPlay";
import { useSolution } from "../use-solution";
import { fetchPuzzle, type FreePuzzle as Stored } from "./api";
import FreePlayer from "./FreePlayer";
import { fits, lastKind } from "./kind";

/** A stored puzzle of free play, at /{genre}/puzzles/{id}. */
export default function FreePuzzle<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
>({
  id,
  solve,
  ...genreProps
}: PuzzleGenre<G, Puzzle, Solution, Action> & { id: string }) {
  const { genre } = genreProps;
  const t = useText();
  const state = useStored(id);
  const puzzle =
    state.status === "ok" && state.puzzle?.genre === genre
      ? state.puzzle
      : undefined;
  const solution = useSolution(puzzle?.puzzle as Puzzle | undefined, solve);
  // A visitor who came by a link gets more of the same, and one who asked for any
  // difficulty goes on with any.
  const asked = useMemo(() => {
    const last = lastKind(genre);
    return puzzle && last && fits(puzzle, last) ? last : puzzle;
  }, [genre, puzzle]);

  if (puzzle && asked && solution.status === "ok") {
    return (
      <FreePlayer
        {...genreProps}
        kind={puzzle}
        puzzle={puzzle.puzzle as Puzzle}
        solution={solution.solution}
        stored={puzzle}
        asked={asked}
      />
    );
  }
  let text = t.daily.loading;
  if (state.status === "error") text = t.daily.error(state.message);
  else if (state.status === "ok" && !puzzle) text = t.daily.notFound;
  else if (solution.status === "error") text = t.daily.error(solution.message);
  return (
    <main className="mx-auto max-w-md px-5 pt-10">
      <p>{text}</p>
    </main>
  );
}

type State =
  | { status: "loading" }
  /** `puzzle` is null when there is none with this id. */
  | { status: "ok"; puzzle: Stored | null }
  | { status: "error"; message: string };

/** Loads a stored puzzle, once per page. */
function useStored(id: string): State {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    fetchPuzzle(id, controller.signal).then(
      (puzzle) => setState({ status: "ok", puzzle }),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        });
      },
    );
    return () => controller.abort();
  }, [id]);
  return state;
}
