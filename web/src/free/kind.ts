/**
 * The kinds of puzzles that a visitor can ask free play for (docs/design.md,
 * 3.4), in the address bar and from page to page.
 */
import {
  defaultMessages as guchopaMessages,
  type Style,
} from "../../players/guchopa";
import { DIFFICULTIES, type Difficulty } from "../../players/shared/difficulty";
import type { Preset } from "../../players/shared/preset";
import { parseSeed } from "../../players/shared/seed";
import { keep, kept } from "../kept";
import type { Genre } from "../routes";

/** What the form picks, but for the seed. */
export interface Kind {
  /** The size of the board. */
  n: number;
  /** The kind of clues. Null for a genre whose puzzles have only one. */
  style: Style | null;
  /** Null is any. For a puzzle, it is one that its engine can't rate. */
  difficulty: Difficulty | null;
}

/** What a genre's form has to choose from. */
export interface Offer {
  /** The puzzles that it recommends. */
  presets: readonly Preset[];
  sizes: readonly number[];
  /** Empty for a genre whose puzzles have only one. */
  styles: readonly Style[];
  difficulties: readonly Difficulty[];
}

/**
 * The kind that a genre offers and that comes closest to the one wanted, with
 * the choices beside it. Where nothing is wanted, it is the first one that the
 * form recommends.
 */
export type Settle = (wanted: Partial<Kind>) => { kind: Kind; offer: Offer };

/** `Settle` for a genre with boards of these `sizes`, of any difficulty. */
export function settleAmong(
  sizes: readonly number[],
  presets: readonly Preset[],
): Settle {
  const offer = { presets, sizes, styles: [], difficulties: DIFFICULTIES };
  const [first] = presets;
  return ({ n = first.size, difficulty = first.difficulty }) => {
    const [nearest] = sizes.toSorted(
      (a, b) => Math.abs(a - n) - Math.abs(b - n),
    );
    return { kind: { n: nearest, style: null, difficulty }, offer };
  };
}

/** Whether a puzzle of the kind `of` is what a visitor gets who asks for `kind`. */
export function fits(of: Kind, kind: Kind): boolean {
  return (
    of.n === kind.n &&
    of.style === kind.style &&
    (kind.difficulty === null || of.difficulty === kind.difficulty)
  );
}

/** What a genre's addresses call the size. */
function sizeName(genre: Genre): string {
  return genre.startsWith("guchopa-") ? "size" : "n";
}

/** A puzzle to generate: the same one each time, until the engine changes. */
export interface Recipe {
  kind: Kind;
  seed: bigint;
}

/**
 * The query string that `parseSearch` reads back as this puzzle, such as
 * `?n=7&difficulty=hard&seed=123`.
 */
export function searchFor(genre: Genre, { kind, seed }: Recipe): string {
  const params = paramsOf(genre, kind);
  params.set("seed", seed.toString());
  return `?${params}`;
}

function paramsOf(genre: Genre, { n, style, difficulty }: Kind) {
  const params = new URLSearchParams({ [sizeName(genre)]: String(n) });
  if (style) params.set("style", style);
  if (difficulty) params.set("difficulty", difficulty);
  return params;
}

/**
 * Reads a puzzle from a query string. Returns null when it doesn't name one. A
 * difficulty or a style that there isn't is dropped, and the size isn't checked:
 * `Settle` has the nearest one.
 */
export function parseSearch(genre: Genre, search: string): Recipe | null {
  const params = new URLSearchParams(search);
  const kind = parseKind(genre, params);
  const seed = parseSeed(params.get("seed") ?? "");
  return kind && seed !== null ? { kind, seed } : null;
}

function parseKind(genre: Genre, params: URLSearchParams): Kind | null {
  const size = params.get(sizeName(genre)) ?? "";
  if (!/^[1-9]\d?$/.test(size)) return null;
  const style = params.get("style") ?? "";
  const difficulty = params.get("difficulty");
  return {
    n: Number(size),
    style:
      genre.startsWith("guchopa-") &&
      Object.hasOwn(guchopaMessages.app.styleName, style)
        ? (style as Style)
        : null,
    difficulty: DIFFICULTIES.find((known) => known === difficulty) ?? null,
  };
}

/** Where a tab keeps what its visitor asked for last, by genre. */
const LAST_KIND = "free-play";

/** Keeps what the visitor asks a genre for, for the next page. */
export function keepKind(genre: Genre, kind: Kind): void {
  keep(`${LAST_KIND}-${genre}`, paramsOf(genre, kind).toString());
}

/** What the visitor asked a genre for last, in this tab. */
export function lastKind(genre: Genre): Kind | null {
  const params = kept(`${LAST_KIND}-${genre}`);
  return params === null ? null : parseKind(genre, new URLSearchParams(params));
}
