import type { Texts } from "../../messages/types";
import type { Assist } from "../../types";
/**
 * What each control does, and what the marks on the board mean, but for the help
 * that the host leaves out. The keyboard has a part of its own, which is folded
 * where the main pointer is a finger: few have a keyboard there.
 */
export declare function ControlsSection({ texts, titleId, assist, }: {
    texts: Texts;
    titleId: string;
    assist: Assist;
}): import("react").JSX.Element;
