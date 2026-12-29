import type { Preset } from "../../shared/preset";
import type { Difficulty, EngineInfo, GenerateRequest, Rules, Style } from "../engine/types";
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
export declare const PRESETS: Record<Rules["hands"], readonly Preset[]>;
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
export declare function settle(info: EngineInfo, wanted: Partial<Settings>): {
    settings: Settings;
    options: Options;
} | null;
/** The recommended puzzle that the settings ask for, if they ask for one. */
export declare function presetOf(settings: Settings, presets: readonly Preset[]): Preset | undefined;
/** The settings that ask for a recommended puzzle, but for the game. */
export declare function settingsFor({ size, difficulty }: Preset): Partial<Settings>;
/** The settings that a request stands for: one without a difficulty asks for any. */
export declare function settingsOf(request: GenerateRequest): Settings;
/** The request for a puzzle with the given settings and seed. */
export declare function requestFor(settings: Settings, seed: string): GenerateRequest;
