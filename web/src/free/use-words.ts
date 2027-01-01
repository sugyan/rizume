import { usePlayerText, useText } from "../i18n/language";
import type { Kind } from "./kind";

/**
 * What a page calls a kind of puzzle, such as 8×8 and Expert. Most puzzles of
 * guchopa have mixed clues, which go without saying.
 */
export function useWords({ n, style, difficulty }: Kind): string[] {
  const t = useText();
  const { styleName } = usePlayerText("guchopa").messages.app;
  return [
    `${n}×${n}`,
    ...(style && style !== "mixed" ? [styleName[style]] : []),
    ...(difficulty ? [t.difficulties[difficulty]] : []),
  ];
}
