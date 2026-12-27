/**
 * Free play's puzzles as query strings (docs/design.md, section 3). Each genre
 * has its own, since each has settings of its own.
 */
import {
  defaultMessages as guchopaMessages,
  parseSeed,
  type GenerateRequest,
} from "../players/guchopa";
import {
  normalizeDifficultyParam,
  type Difficulty,
  type PuzzleRequest,
} from "../players/skyscrapers";
import {
  normalizeDifficultyParam as zebraLoopDifficulty,
  parseSeed as parseZebraLoopSeed,
  PUZZLE_SIZES as ZEBRA_LOOP_SIZES,
  type PuzzleRequest as ZebraLoopRequest,
} from "../players/zebra-loop";

/** The board sizes Skyscrapers' `<PuzzleApp>` offers. */
const MIN_N = 4;
const MAX_N = 8;

/** Seeds are u64 values: `generate_puzzle` rejects anything else. */
const MAX_SEED = 2n ** 64n - 1n;

/**
 * Reads a Skyscrapers puzzle from a query string such as
 * `?n=7&seed=123&difficulty=hard`. Returns null when the query doesn't name a
 * puzzle `<PuzzleApp>` can generate. An unknown difficulty is dropped, so the
 * puzzle is generated at any difficulty.
 */
export function parseSkyscrapersSearch(search: string): PuzzleRequest | null {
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

/** The query string that `parseSkyscrapersSearch` reads back as this puzzle. */
export function skyscrapersSearch(
  n: number,
  seed: string,
  difficulty: Difficulty | null,
): string {
  const params = new URLSearchParams({ n: String(n), seed });
  if (difficulty) params.set("difficulty", difficulty);
  return `?${params}`;
}

/** `id`, if it is one of the ids that `names` has a name for. */
function knownId<T extends string>(
  names: Record<T, string>,
  id: string | null,
): T | undefined {
  return id !== null && Object.hasOwn(names, id) ? (id as T) : undefined;
}

/**
 * Reads a guchopa puzzle from a query string such as
 * `?size=6&difficulty=hard&style=mixed&seed=123`, which guchopa's own web app
 * reads too. Returns null when the query doesn't name a puzzle. An unknown
 * difficulty or style is dropped, as for Skyscrapers. The size isn't checked:
 * `<PuzzleApp>` generates the nearest puzzle that the engine offers.
 */
export function parseGuchopaSearch(search: string): GenerateRequest | null {
  const params = new URLSearchParams(search);
  const size = params.get("size") ?? "";
  const seed = parseSeed(params.get("seed") ?? "");
  if (!/^[1-9]\d?$/.test(size) || seed === null) return null;

  const difficulty = knownId(
    guchopaMessages.difficulty,
    params.get("difficulty"),
  );
  const style = knownId(guchopaMessages.app.styleName, params.get("style"));
  return {
    rules: { hands: params.get("hands") === "3" ? 3 : 2 },
    size: Number(size),
    seed,
    ...(difficulty && { difficulty }),
    ...(style && { style }),
  };
}

/** The query string that `parseGuchopaSearch` reads back as this puzzle. */
export function guchopaSearch(request: GenerateRequest): string {
  const { rules, size, seed, difficulty, style } = request;
  const params = new URLSearchParams();
  if (rules.hands !== 2) params.set("hands", String(rules.hands));
  params.set("size", String(size));
  if (difficulty) params.set("difficulty", difficulty);
  if (style) params.set("style", style);
  params.set("seed", seed);
  return `?${params}`;
}

/**
 * Reads a Zebra Loop puzzle from a query string such as
 * `?n=8&seed=123&difficulty=hard`, which Zebra Loop's own web app reads too.
 * Returns null when the query doesn't name a puzzle `<PuzzleApp>` offers. An
 * unknown difficulty is dropped, as for Skyscrapers.
 */
export function parseZebraLoopSearch(search: string): ZebraLoopRequest | null {
  const params = new URLSearchParams(search);
  const n = ZEBRA_LOOP_SIZES.find((size) => String(size) === params.get("n"));
  const seed = parseZebraLoopSeed(params.get("seed") ?? "");
  if (n === undefined || seed === null) return null;

  const difficulty = zebraLoopDifficulty(params.get("difficulty"));
  return { n, seed, ...(difficulty && { difficulty }) };
}

/** The query string that `parseZebraLoopSearch` reads back as this puzzle. */
export const zebraLoopSearch = skyscrapersSearch;
