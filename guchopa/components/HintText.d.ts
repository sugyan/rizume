import type { HintFrame } from "../hint/frame";
import type { SymbolSet } from "../symbols/types";
/** What a frame of a hint says, for the panel of the hint. */
export declare function HintText({ frame, symbols, }: {
    frame: HintFrame;
    symbols: SymbolSet;
}): import("react").JSX.Element;
