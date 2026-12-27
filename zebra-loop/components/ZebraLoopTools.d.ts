import type { Texts } from "../messages/types";
interface ZebraLoopToolsProps {
    autoCrosses: boolean;
    onAutoCrossesChange: (on: boolean) => void;
    /** Whether an automatic cross is on the board, which its note explains. */
    noted: boolean;
    texts: Texts;
}
/**
 * The tools that belong to this puzzle: the switch for the automatic crosses.
 * The controls that any puzzle has are those of `CommonControls`. The tools come
 * last, under the notes, since they are rarely used: an open hint may move them.
 */
export declare function ZebraLoopTools({ autoCrosses, onAutoCrossesChange, noted, texts, }: ZebraLoopToolsProps): import("react").JSX.Element;
export {};
