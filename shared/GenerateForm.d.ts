import { type ReactNode } from "react";
import type { Difficulty } from "./difficulty";
import type { DialogMessages, FormMessages } from "./messages";
import type { Generator } from "./use-generator";
/** What the form says, out of the messages of a player. */
interface Messages extends Pick<DialogMessages, "howToPlay" | "cancel"> {
    form: FormMessages;
}
interface ChoiceProps<T> {
    legend: string;
    options: readonly {
        value: T;
        label: string;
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
/** The choice of a board size, which is the first one in every form. */
export declare function SizeChoice({ messages: { form }, sizes, value, onChange, }: {
    messages: Messages;
    sizes: readonly number[];
    value: number;
    onChange: (size: number) => void;
}): import("react").JSX.Element;
/** The choice of a difficulty, which is the last one in every form. `null` is any. */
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
    onShowHowToPlay: () => void;
    /** The choices: `SizeChoice`, those of the genre's own, `DifficultyChoice`. */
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
export declare function GenerateForm({ messages: { form, howToPlay, cancel }, generator: { request, slow, stop }, problem, onGenerate, onShowHowToPlay, children, }: GenerateFormProps): import("react").JSX.Element;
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
