import { useEffect, useState } from "react";

export type SolutionState<Solution> =
  | { status: "solving" }
  | { status: "ok"; solution: Solution }
  | { status: "error"; message: string };

/**
 * Solves a puzzle that came without its solution, such as a daily puzzle
 * from the API, with the genre engine's `solve`. A player needs the solution
 * for completion, the Check button and hints. Solving loads the engine's
 * WebAssembly, which hints need anyway, and then takes a few milliseconds.
 */
export function useSolution<Puzzle, Solution>(
  puzzle: Puzzle | undefined,
  solve: (puzzle: Puzzle) => Promise<Solution | null>,
): SolutionState<Solution> {
  // The puzzle each result belongs to, so a new puzzle shows as solving
  // until its own result arrives.
  const [result, setResult] = useState<{
    puzzle: Puzzle;
    state: SolutionState<Solution>;
  } | null>(null);
  useEffect(() => {
    if (!puzzle) return;
    let cancelled = false;
    const settle = (state: SolutionState<Solution>) => {
      if (!cancelled) setResult({ puzzle, state });
    };
    solve(puzzle).then(
      (solution) =>
        settle(
          solution
            ? { status: "ok", solution }
            : { status: "error", message: "the puzzle has no single solution" },
        ),
      (error: unknown) =>
        settle({
          status: "error",
          message: error instanceof Error ? error.message : String(error),
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [puzzle, solve]);
  return result?.puzzle === puzzle && result
    ? result.state
    : { status: "solving" };
}
