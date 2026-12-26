import type { Texts } from "../texts";
import type { Translation } from "../translation";
import { guchopa, guchopaSymbols } from "./guchopa";
import { pages } from "./pages";
import { skyscrapers } from "./skyscrapers";
import { zebraLoop } from "./zebra-loop";

/**
 * What the site shows in Japanese. The terms are those of
 * docs/glossary-ja.md, and so is the style: です・ます, half-width digits and
 * letters, and no space beside them.
 */
export const ja: Translation<Texts> = {
  pages,
  skyscrapers: { messages: skyscrapers },
  guchopa: { messages: guchopa, symbols: guchopaSymbols },
  "zebra-loop": { messages: zebraLoop },
};
