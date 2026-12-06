import {
  normalizeDifficultyParam,
  type Difficulty,
  type PuzzleRequest,
} from "skyscrapers-player";

/** The board sizes `<PuzzleApp>` offers. */
const MIN_N = 4;
const MAX_N = 8;

/** Seeds are u64 values: `generate_puzzle` rejects anything else. */
const MAX_SEED = 2n ** 64n - 1n;

/**
 * Reads a free-play puzzle from a query string such as
 * `?n=7&seed=123&difficulty=hard`. Returns null when the query doesn't name a
 * puzzle `<PuzzleApp>` can generate. An unknown difficulty is dropped, so the
 * puzzle is generated at any difficulty.
 */
export function parseFreePlaySearch(search: string): PuzzleRequest | null {
  const params = new URLSearchParams(search);
  const n = Number(params.get("n"));
  if (!Number.isInteger(n) || n < MIN_N || n > MAX_N) return null;

  const seedParam = params.get("seed");
  if (!seedParam || !/^\d+$/.test(seedParam)) return null;
  const seed = BigInt(seedParam);
  if (seed > MAX_SEED) return null;

  const difficulty = normalizeDifficultyParam(params.get("difficulty"));
  return difficulty ? { n, seed, difficulty } : { n, seed };
}

/** The query string that `parseFreePlaySearch` reads back as this puzzle. */
export function freePlaySearch(
  n: number,
  seed: string,
  difficulty: Difficulty | null,
): string {
  const params = new URLSearchParams({ n: String(n), seed });
  if (difficulty) params.set("difficulty", difficulty);
  return `?${params}`;
}
