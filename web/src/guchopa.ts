import type { Rules } from "../players/guchopa";

/** guchopa's two games, each a genre of its own (docs/design.md, 3.2). */
export type GuchopaGenre = "guchopa" | "guchopa-3";

/** The rules of each game, by its genre: how many hands it has. */
export const GUCHOPA_RULES: Record<GuchopaGenre, Rules> = {
  guchopa: { hands: 2 },
  "guchopa-3": { hands: 3 },
};
