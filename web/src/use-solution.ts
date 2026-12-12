import { useEffect, useState } from "react";
import type { PuzzleResult } from "skyscrapers-player";
import { solvePuzzle } from "./engine/wasm-engine";

export type SolutionState =
  | { status: "solving" }
  | { status: "ok"; solution: PuzzleResult["solution"] }
  | { status: "error"; message: string };

/**
 * Solves a puzzle that came without its solution, such as a daily puzzle
 * from the API. `<Player>` needs the solution for completion, the Check
 * button and hints. Solving loads the engine's WebAssembly, which hints need
 * anyway, and then takes a few milliseconds.
 */
export function useSolution(
  puzzle: PuzzleResult["puzzle"] | undefined,
): SolutionState {
  // The puzzle each result belongs to, so a new puzzle shows as solving
  // until its own result arrives.
  const [result, setResult] = useState<{
    puzzle: PuzzleResult["puzzle"];
    state: SolutionState;
  } | null>(null);
  useEffect(() => {
    if (!puzzle) return;
    let cancelled = false;
    const settle = (state: SolutionState) => {
      if (!cancelled) setResult({ puzzle, state });
    };
    solvePuzzle(puzzle).then(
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
  }, [puzzle]);
  return result?.puzzle === puzzle && result
    ? result.state
    : { status: "solving" };
}
