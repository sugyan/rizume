import { type ComponentProps } from "react";
/**
 * Which palette a component uses: `auto` follows the colour scheme of the
 * system, `light` and `dark` fix it.
 */
export type Theme = "auto" | "light" | "dark";
interface RootProps extends ComponentProps<"div"> {
    theme?: Theme | undefined;
}
/**
 * The outer element of a component. It becomes the themed root of the player,
 * the element that carries the class `guchopa-player` and the theme, unless
 * it is rendered inside another root: then it inherits that theme and its
 * own `theme` is ignored.
 */
export declare function Root({ theme, className, children, ...rest }: RootProps): import("react").JSX.Element;
export {};
