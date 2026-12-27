import type { Texts } from "../messages/types";
/**
 * The way on from a solved puzzle, as large as the buttons of `Controls`. While
 * the next puzzle is in the making it says so and takes no press.
 */
export declare function NextPuzzleButton({ onClick, pending, texts, }: {
    onClick: () => void;
    pending: boolean;
    texts: Texts;
}): import("react").JSX.Element;
