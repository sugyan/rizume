/**
 * Free play's puzzles as query strings (docs/design.md, section 3). Each genre
 * has its own, since each has settings of its own.
 */
import {
  defaultMessages as guchopaMessages,
  parseSeed as parseGuchopaSeed,
  type GenerateRequest,
} from "../players/guchopa";
import { parseSeed } from "../players/shared/seed";
import {
  normalizeDifficultyParam as skyscrapersDifficulty,
  PUZZLE_SIZES as SKYSCRAPERS_SIZES,
  type Difficulty,
  type PuzzleRequest,
} from "../players/skyscrapers";
import {
  normalizeDifficultyParam as zebraLoopDifficulty,
  PUZZLE_SIZES as ZEBRA_LOOP_SIZES,
  type PuzzleRequest as ZebraLoopRequest,
} from "../players/zebra-loop";

/**
 * Reads a puzzle from a query string such as `?n=7&seed=123&difficulty=hard`,
 * for a genre whose `<PuzzleApp>` offers these `sizes`. Returns null when the
 * query doesn't name a puzzle that it can generate. An unknown difficulty is
 * dropped, so the puzzle is generated at any difficulty.
 */
function parseSearch<D extends string>(
  search: string,
  sizes: readonly number[],
  readDifficulty: (raw: string | null) => D | undefined,
) {
  const params = new URLSearchParams(search);
  const n = sizes.find((size) => String(size) === params.get("n"));
  const seed = parseSeed(params.get("seed") ?? "");
  if (n === undefined || seed === null) return null;

  const difficulty = readDifficulty(params.get("difficulty"));
  return { n, seed, ...(difficulty && { difficulty }) };
}

/** Reads a Skyscrapers puzzle from a query string. */
export function parseSkyscrapersSearch(search: string): PuzzleRequest | null {
  return parseSearch(search, SKYSCRAPERS_SIZES, skyscrapersDifficulty);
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

/** A guchopa puzzle, but for the game it is of, which the page's path names. */
type GuchopaRequest = Omit<GenerateRequest, "rules">;

/**
 * Reads a guchopa puzzle from a query string such as
 * `?size=6&difficulty=hard&style=mixed&seed=123`. Returns null when the query
 * doesn't name a puzzle. An unknown difficulty or style is dropped, as for
 * Skyscrapers. The size isn't checked: `<PuzzleApp>` generates the nearest
 * puzzle that the engine offers.
 */
export function parseGuchopaSearch(search: string): GuchopaRequest | null {
  const params = new URLSearchParams(search);
  const size = params.get("size") ?? "";
  const seed = parseGuchopaSeed(params.get("seed") ?? "");
  if (!/^[1-9]\d?$/.test(size) || seed === null) return null;

  const difficulty = knownId(
    guchopaMessages.difficulty,
    params.get("difficulty"),
  );
  const style = knownId(guchopaMessages.app.styleName, params.get("style"));
  return {
    size: Number(size),
    seed,
    ...(difficulty && { difficulty }),
    ...(style && { style }),
  };
}

/** The query string that `parseGuchopaSearch` reads back as this puzzle. */
export function guchopaSearch(request: GuchopaRequest): string {
  const { size, seed, difficulty, style } = request;
  const params = new URLSearchParams({ size: String(size) });
  if (difficulty) params.set("difficulty", difficulty);
  if (style) params.set("style", style);
  params.set("seed", seed);
  return `?${params}`;
}

/** Reads a Zebra Loop puzzle from a query string. */
export function parseZebraLoopSearch(search: string): ZebraLoopRequest | null {
  return parseSearch(search, ZEBRA_LOOP_SIZES, zebraLoopDifficulty);
}

/** The query string that `parseZebraLoopSearch` reads back as this puzzle. */
export const zebraLoopSearch = skyscrapersSearch;
