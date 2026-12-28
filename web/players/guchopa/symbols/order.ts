import type { Hand, Rules } from "../engine/types";
import { handsInPlay } from "../state/rules";
import type { SymbolSet } from "./types";

/** The hands in play in the order in which the player shows and names them. */
export function handsInOrder(
  rules: Rules,
  { order }: SymbolSet,
): readonly Hand[] {
  return rules.hands === 3 && order !== undefined ? order : handsInPlay(rules);
}
