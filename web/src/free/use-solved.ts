import { useEffect, useState } from "react";
import { fetchSolved, type SolvedPuzzle } from "./api";

/** The puzzles of free play that the visitor solved, as far back as loaded. */
interface Solved {
  /** The latest first. */
  puzzles: readonly SolvedPuzzle[];
  /** Whether there are others, further back. */
  more: boolean;
  /** Whether a page of them is on its way. */
  loading: boolean;
  /** Why the last page didn't come, or null. */
  error: string | null;
}

/** Loads them a page at a time: the first one, and with each `load` the next. */
export function useSolved(): Solved & { load: () => void } {
  const [solved, setSolved] = useState<Solved>({
    puzzles: [],
    more: false,
    loading: true,
    error: null,
  });
  // Each new object asks for a page, also for one that didn't come.
  const [page, setPage] = useState<{ before: number | null }>({ before: null });
  useEffect(() => {
    const controller = new AbortController();
    fetchSolved(page.before, controller.signal).then(
      ({ puzzles, more }) =>
        setSolved((solved) => ({
          puzzles: [...solved.puzzles, ...puzzles],
          more,
          loading: false,
          error: null,
        })),
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setSolved((solved) => ({
          ...solved,
          loading: false,
          error: error instanceof Error ? error.message : String(error),
        }));
      },
    );
    return () => controller.abort();
  }, [page]);

  const load = () => {
    if (solved.loading) return;
    setSolved({ ...solved, loading: true, error: null });
    setPage({ before: solved.puzzles.at(-1)?.play.createdAt ?? null });
  };
  return { ...solved, load };
}
