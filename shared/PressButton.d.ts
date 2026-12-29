import type { ComponentProps } from "react";
/**
 * A button on which every tap counts once (tap.ts). It has the focus by then, which
 * a finger, and any press in Safari, would give it later or never: a dialog that it
 * opens gives the focus back to it.
 */
export declare function PressButton({ onPress, ...props }: ComponentProps<"button"> & {
    onPress: () => void;
}): import("react").JSX.Element;
