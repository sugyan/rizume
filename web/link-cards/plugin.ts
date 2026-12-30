import { existsSync } from "node:fs";
import type { Plugin } from "vite";
import {
  HEIGHT,
  LINK_CARDS,
  SITE_CARD,
  WIDTH,
  type LinkCard,
} from "./cards.ts";

/** The line of index.html that a card's title and tags replace. */
const TITLE = "<title>Rizume</title>";

/**
 * Gives every page its link card, for the sites that read them from the HTML
 * (docs/design.md, 3.3). The page of the build gets the site's card, and each
 * other card a copy of that page with its own tags, cards/{name}.html. The
 * assets' `_redirects` serve the copies in place of the page, so no page needs
 * a request to the Worker. `origin` is where the site will be: the address of a
 * picture has to be a whole one.
 */
export function linkCardPages(origin: string): Plugin {
  return {
    name: "link-card-pages",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const page = bundle["index.html"];
      const html = page?.type === "asset" ? String(page.source) : "";
      if (page?.type !== "asset" || !html.includes(TITLE)) {
        this.error(`The build has no index.html with ${TITLE}.`);
      }
      const pictures = `${this.environment.config.publicDir}/cards`;
      const rules: string[] = [];
      for (const card of LINK_CARDS) {
        if (!existsSync(`${pictures}/${card.name}.png`)) {
          this.error(`No picture for ${card.name}: run npm run link-cards.`);
        }
        const source = withCard(html, card, origin);
        if (card === SITE_CARD) {
          page.source = source;
          continue;
        }
        const fileName = `cards/${card.name}.html`;
        this.emitFile({ type: "asset", fileName, source });
        for (const path of card.paths) {
          const rule = `${path} /cards/${card.name} 200\n`;
          // Rules without a placeholder have to come first.
          if (path.includes(":")) rules.push(rule);
          else rules.unshift(rule);
        }
      }
      this.emitFile({
        type: "asset",
        fileName: "_redirects",
        source: rules.join(""),
      });
    },
  };
}

/** The page with the title and the tags of a card. */
function withCard(html: string, card: LinkCard, origin: string): string {
  const properties = {
    "og:type": "website",
    "og:site_name": "Rizume",
    "og:title": card.title,
    "og:image": `${origin}/cards/${card.name}.png`,
    "og:image:width": WIDTH,
    "og:image:height": HEIGHT,
    "og:image:alt": card.alt,
  };
  return html.replace(
    TITLE,
    [
      `<title>${card.title}</title>`,
      ...Object.entries(properties).map(
        ([property, content]) =>
          `<meta property="${property}" content="${content}" />`,
      ),
      // X asks for the large picture by a tag of its own.
      '<meta name="twitter:card" content="summary_large_image" />',
    ].join("\n    "),
  );
}
