import type { ReactNode } from "react";
import type { ControlsMessages } from "./messages";
interface CheckResultProps {
    messages: ControlsMessages;
    /** How many entries are wrong. */
    mistakes: number;
    /** Follows when there are mistakes: how to see them, or what to do about them. */
    more?: string;
}
/**
 * What Check found, for the line right under the buttons. The board marks the
 * entries that are wrong.
 */
export declare function CheckResult({ messages, mistakes, more }: CheckResultProps): import("react").JSX.Element;
/** Good news has a color and a mark of its own, so that it is seen as an answer. */
export declare function Good({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
export {};
