import {
  defaultMessages as guchopaMessages,
  handSymbols,
} from "../../players/guchopa";
import { defaultMessages as skyscrapersMessages } from "../../players/skyscrapers";
import { defaultMessages as zebraLoopMessages } from "../../players/zebra-loop";
import { en } from "./en";

/**
 * Every text the site shows, in English: those of its own pages, and for a
 * genre the props of its player that hold the player's.
 */
export const english = {
  pages: en,
  skyscrapers: { messages: skyscrapersMessages },
  guchopa: { messages: guchopaMessages, symbols: handSymbols },
  "zebra-loop": { messages: zebraLoopMessages },
};

/** The shape of every language's texts. */
export type Texts = typeof english;
