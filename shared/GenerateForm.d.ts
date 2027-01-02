import { type ReactNode } from "react";
import type { Difficulty } from "./difficulty";
import type { DialogMessages, FormMessages, FrameMessages } from "./messages";
import type { Preset } from "./preset";
import type { Generator } from "./use-generator";
/** What the form says, out of the messages of a player. */
interface Messages extends Pick<DialogMessages, "howToPlay" | "cancel">, Pick<FrameMessages, "madeOf"> {
    form: FormMessages;
}
interface ChoiceProps<T> {
    legend: string;
    options: readonly {
        value: T;
        label: string;
        /** Stands under the label, in smaller letters. */
        detail?: string;
        /** Shown in place of the label, which then only names the option. */
        picture?: ReactNode;
    }[];
    value: T;
    onChange: (value: T) => void;
    /** How many options stand side by side. */
    columns?: keyof typeof COLUMNS;
}
declare const COLUMNS: {
    2: string;
    3: string;
    5: string;
};
/**
 * One choice of the form, with all its options in sight: radio buttons that look
 * like buttons. They stand in columns, so that the same size is at the same place
 * for every puzzle, however long the labels are in a language.
 */
export declare function Choice<T extends string | number | null>({ legend, options, value, onChange, columns, }: ChoiceProps<T>): import("react").JSX.Element;
interface PresetChoiceProps {
    messages: Messages;
    names: Record<Difficulty, string>;
    /** Where there are none, everything is chosen by itself. */
    presets: readonly Preset[];
    /** The one that is picked, if what is picked is one of them. */
    value: Preset | undefined;
    onChange: (preset: Preset) => void;
    /** The names of what is picked, as for `madeOf`. */
    picked: Parameters<FrameMessages["madeOf"]>;
    /** The choices of everything by itself. */
    children: ReactNode;
}
/**
 * The first choice of every form: a puzzle that the genre recommends, with its size
 * and its difficulty in one. The choice of everything by itself is behind a button
 * under it. It is open from the start where something else is picked, and says what
 * that is while it is closed, so that the form always shows what it asks for.
 */
export declare function PresetChoice({ messages: { form, madeOf }, names, presets, value, onChange, picked, children, }: PresetChoiceProps): string | number | bigint | boolean | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | import("react").JSX.Element | null | undefined;
/** The choice of a board size, which is the first one of those that `PresetChoice` opens. */
export declare function SizeChoice({ messages: { form }, sizes, value, onChange, }: {
    messages: Messages;
    sizes: readonly number[];
    value: number;
    onChange: (size: number) => void;
}): import("react").JSX.Element;
/** The choice of a difficulty, which is the last one of them. `null` is any. */
export declare function DifficultyChoice({ messages: { form }, names, difficulties, value, onChange, }: {
    messages: Messages;
    names: Record<Difficulty, string>;
    difficulties: readonly Difficulty[];
    value: Difficulty | null;
    onChange: (difficulty: Difficulty | null) => void;
}): import("react").JSX.Element;
interface GenerateFormProps {
    messages: Messages;
    generator: Pick<Generator<unknown>, "request" | "slow" | "stop">;
    /** What went wrong with the last request, in words. */
    problem: string | null;
    /** Asks for a puzzle, with a seed drawn at random where there is none. */
    onGenerate: (seed: bigint | null) => void;
    /**
     * For a host that has puzzles already: a button that gives one of them comes
     * first, and the one that generates a puzzle second.
     */
    ready?: {
        /** What the button says. */
        label: string;
        /** Stands under the two, and tells them apart. */
        note: string;
        /** Called unless there is a seed, which names a puzzle to generate. */
        onPlay: () => void;
    };
    onShowHowToPlay: () => void;
    /**
     * The choices: `PresetChoice`, and in it `SizeChoice`, those of the genre's own and
     * `DifficultyChoice`.
     */
    children: ReactNode;
}
/**
 * The form that asks for a new puzzle, which looks and works the same for every
 * genre.
 *
 * It stays usable while the engine works: a change to it gives up the request,
 * which is for a puzzle that nobody asks for any more. What goes wrong takes the
 * place of the text under the seed, so that the button stays where it is.
 */
export declare function GenerateForm({ messages: { form, howToPlay, cancel }, generator: { request, slow, stop }, problem, onGenerate, ready, onShowHowToPlay, children, }: GenerateFormProps): import("react").JSX.Element;
/**
 * Stands in the place of the form, for example while the puzzle that a link names
 * is in the making. An `alert` is something that went wrong.
 */
export declare function Notice({ children, alert, button, }: {
    children: ReactNode;
    alert?: boolean;
    button?: {
        label: string;
        onPress: () => void;
    } | false;
}): import("react").JSX.Element;
export {};
