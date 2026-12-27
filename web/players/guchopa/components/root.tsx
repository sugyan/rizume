import { createContext, useContext, type ComponentProps } from "react";
import { classNames } from "./css";

/**
 * Which palette a component uses: `auto` follows the colour scheme of the
 * system, `light` and `dark` fix it.
 */
export type Theme = "auto" | "light" | "dark";

const InsideRoot = createContext(false);

interface RootProps extends ComponentProps<"div"> {
  theme?: Theme | undefined;
}

/**
 * The outer element of a component. It becomes the themed root of the player,
 * the element that carries the class `guchopa-player` and the theme, unless
 * it is rendered inside another root: then it inherits that theme and its
 * own `theme` is ignored.
 */
export function Root({
  theme = "auto",
  className,
  children,
  ...rest
}: RootProps) {
  const nested = useContext(InsideRoot);
  return (
    <div
      {...rest}
      className={classNames(!nested && "guchopa-player", className)}
      data-theme={nested || theme === "auto" ? undefined : theme}
    >
      <InsideRoot value={true}>{children}</InsideRoot>
    </div>
  );
}
