import type { ControlsMessages } from "./messages";
/**
 * That the board is solved, for the line right under the buttons. The rest of the
 * celebration is up to the board and the page.
 */
export declare function Solved({ messages }: {
    messages: ControlsMessages;
}): import("react").JSX.Element;
/**
 * The way on from a solved puzzle, as large as the buttons of `Controls`, for the
 * place beside `Solved`. One that is busy says so with its label and takes no
 * press. It is not disabled, which would take the focus from it.
 */
export declare function NextPuzzleButton({ label, onPress, busy, }: {
    label: string;
    onPress: () => void;
    busy: boolean;
}): import("react").JSX.Element;
