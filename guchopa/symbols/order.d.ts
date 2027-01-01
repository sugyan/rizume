import type { Hand, Rules } from "../engine/types";
import type { SymbolSet } from "./types";
/** The hands in play in the order in which the player shows and names them. */
export declare function handsInOrder(rules: Rules, { order }: SymbolSet): readonly Hand[];
