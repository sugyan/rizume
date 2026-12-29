import { DIFFICULTIES } from "../../shared/difficulty";
import type { Preset } from "../../shared/preset";
import type {
  Difficulty,
  EngineInfo,
  GameInfo,
  GenerateRequest,
  Rules,
  Style,
} from "../engine/types";

/** What the form of `PuzzleApp` asks for, apart from the seed. */
export interface Settings {
  hands: Rules["hands"];
  size: number;
  style: Style;
  /** `null` asks for a puzzle of any difficulty. */
  difficulty: Difficulty | null;
}

/** What the form offers next to its settings: each list holds the choices for one setting. */
export interface Options {
  /** The games, each by the number of its hands. */
  games: Rules["hands"][];
  /** The recommended puzzles of the chosen game. */
  presets: Preset[];
  /** The sizes of the chosen game. */
  sizes: number[];
  /** The styles of the chosen size. */
  styles: Style[];
  /**
   * The difficulties that can be asked for with the chosen size and style,
   * easiest first. A puzzle that is asked for without one can still be
   * rated with a difficulty that is not in this list.
   */
  difficulties: Difficulty[];
}

/**
 * The puzzles that the form recommends for each game. All of them have mixed clues.
 * The first one is what the form starts with where an engine offers it.
 *
 * None is on a board where a line has only two of each hand, 4×4 with two hands and
 * 6×6 with three: the rule against three in a row means nothing there.
 */
export const PRESETS: Record<Rules["hands"], readonly Preset[]> = {
  2: [
    { tier: "beginner", size: 6, difficulty: "easy" },
    { tier: "intermediate", size: 6, difficulty: "hard" },
    { tier: "advanced", size: 8, difficulty: "expert" },
  ],
  3: [
    { tier: "beginner", size: 9, difficulty: "easy" },
    { tier: "intermediate", size: 9, difficulty: "medium" },
    { tier: "advanced", size: 9, difficulty: "expert" },
  ],
};

/**
 * The difficulty to settle on among those that a size and a style offer:
 * the wanted one or else the hardest one below it, and the easiest one
 * where none is below it or none is wanted. `null` wants any difficulty,
 * and only then is the answer `null`.
 */
function settledDifficulty(
  offered: readonly Difficulty[],
  wanted: Difficulty | null | undefined,
): Difficulty | null {
  if (wanted === null) return null;
  const tiers = DIFFICULTIES.filter((tier) => offered.includes(tier));
  const level = wanted === undefined ? 0 : DIFFICULTIES.indexOf(wanted);
  return (
    tiers.findLast((tier) => DIFFICULTIES.indexOf(tier) <= level) ??
    tiers[0] ??
    null
  );
}

/**
 * What an engine can be asked for: its games without the styles that list
 * no difficulty, the sizes that are left without a style and the games that
 * are left without a size.
 */
function offered(info: EngineInfo): GameInfo[] {
  return info.games
    .map((game) => ({
      rules: game.rules,
      sizes: game.sizes
        .map(({ size, styles }) => ({
          size,
          styles: styles.filter((style) => style.difficulties.length > 0),
        }))
        .filter(({ styles }) => styles.length > 0),
    }))
    .filter(({ sizes }) => sizes.length > 0);
}

/**
 * The settings that an engine offers and that come closest to the wanted
 * ones, with the choices next to them. A wanted game or style that is not
 * offered gives way to the first one, a size to the nearest one, and a
 * difficulty to the hardest one below it, or to the easiest one where the
 * size and the style offer none below it.
 *
 * Where no difficulty is named, which is how the form starts, the easiest
 * one is taken. Any difficulty is a wish of its own, `null`, and never takes
 * the place of another one: a generator can choose a puzzle with more care
 * when it knows that it is to be an easy one, and a puzzle of any difficulty
 * that turns out to be easy has had no such care.
 *
 * Returns `null` when the engine offers nothing.
 */
export function settle(
  info: EngineInfo,
  wanted: Partial<Settings>,
): { settings: Settings; options: Options } | null {
  const games = offered(info);
  const game =
    games.find(({ rules }) => rules.hands === wanted.hands) ?? games[0];
  if (game === undefined) return null;

  const presets = PRESETS[game.rules.hands];
  const target = wanted.size ?? presets[0].size;
  // The sort is stable: of two sizes that are equally near, the one listed first wins.
  const [size] = game.sizes.toSorted(
    (a, b) => Math.abs(a.size - target) - Math.abs(b.size - target),
  );
  if (size === undefined) return null;

  const style =
    size.styles.find((item) => item.style === (wanted.style ?? "mixed")) ??
    size.styles[0];
  if (style === undefined) return null;

  const difficulty = settledDifficulty(style.difficulties, wanted.difficulty);

  return {
    settings: {
      hands: game.rules.hands,
      size: size.size,
      style: style.style,
      difficulty,
    },
    options: {
      games: games.map(({ rules }) => rules.hands),
      presets: presets.filter(({ size, difficulty }) =>
        game.sizes
          .find((item) => item.size === size)
          ?.styles.find((item) => item.style === "mixed")
          ?.difficulties.includes(difficulty),
      ),
      sizes: game.sizes.map((item) => item.size),
      styles: size.styles.map((item) => item.style),
      difficulties: [...style.difficulties],
    },
  };
}

/** The recommended puzzle that the settings ask for, if they ask for one. */
export function presetOf(
  settings: Settings,
  presets: readonly Preset[],
): Preset | undefined {
  return presets.find(
    ({ size, difficulty }) =>
      settings.style === "mixed" &&
      settings.size === size &&
      settings.difficulty === difficulty,
  );
}

/** The settings that ask for a recommended puzzle, but for the game. */
export function settingsFor({ size, difficulty }: Preset): Partial<Settings> {
  return { size, difficulty, style: "mixed" };
}

/** The settings that a request stands for: one without a difficulty asks for any. */
export function settingsOf(request: GenerateRequest): Settings {
  return {
    hands: request.rules.hands,
    size: request.size,
    style: request.style ?? "mixed",
    difficulty: request.difficulty ?? null,
  };
}

/** The request for a puzzle with the given settings and seed. */
export function requestFor(settings: Settings, seed: string): GenerateRequest {
  return {
    rules: { hands: settings.hands },
    size: settings.size,
    seed,
    ...(settings.difficulty === null
      ? {}
      : { difficulty: settings.difficulty }),
    style: settings.style,
  };
}
