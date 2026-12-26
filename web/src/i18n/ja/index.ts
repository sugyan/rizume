import type { Texts } from "../texts";
import type { Translation } from "../translation";
import { pages } from "./pages";
import { skyscrapers } from "./skyscrapers";

/**
 * What the site shows in Japanese. The terms are those of
 * docs/glossary-ja.md, and so is the style: です・ます, half-width digits and
 * letters, and no space beside them.
 */
export const ja: Translation<Texts> = {
  pages,
  skyscrapers: { messages: skyscrapers },
};
