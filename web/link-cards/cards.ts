/**
 * The site's link cards: what a link to one of its pages shows where it is
 * posted, such as on Bluesky (docs/design.md, 3.3). A card is a picture, which
 * draw.ts takes of the page in this folder, and a title. plugin.ts puts them
 * into the pages.
 */
import type { Tier } from "../players/shared/preset.ts";
import { GENRES, type Genre } from "../src/routes.ts";
import { pageTitle } from "../src/title.ts";

export interface LinkCard {
  /** The name of its picture, public/cards/{name}.png. */
  name: string;
  title: string;
  /** What the picture shows, for those who can't see it. */
  alt: string;
  /** The puzzle on it. Null on the site's card, which has one of each kind. */
  puzzle: { genre: Genre; tier: Tier | null; sizes: number[] } | null;
  /**
   * The paths of its pages, as `_redirects` takes them. Every other page has
   * the site's card. No page may fit two of them, of whatever cards: where one
   * did, `wrangler dev` took the first of the two, and Cloudflare the last.
   */
  paths: string[];
}

/** The size of a picture, in pixels. */
export const WIDTH = 1200;
export const HEIGHT = 630;

/** The tiers, by the names of the English pages. */
export const TIERS: Record<Tier, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

/**
 * The genres, by those names too, and the sizes of the daily boards. A change
 * here needs new pictures: `npm run link-cards`.
 */
export const DAILY: Record<
  Genre,
  { name: string; sizes: Record<Tier, number[]> }
> = {
  skyscrapers: {
    name: "Skyscrapers",
    sizes: { beginner: [4], intermediate: [5], advanced: [6] },
  },
  "zebra-loop": {
    name: "Zebra Loop",
    sizes: { beginner: [6], intermediate: [8], advanced: [8, 9] },
  },
  "guchopa-2": {
    name: "Guchopa 2",
    sizes: { beginner: [6], intermediate: [6], advanced: [8] },
  },
  "guchopa-3": {
    name: "Guchopa 3",
    sizes: { beginner: [9], intermediate: [9], advanced: [9] },
  },
};

/** The card of every page that has none of those below. */
export const SITE_CARD: LinkCard = {
  name: "site",
  title: pageTitle(null),
  alt: "Three solved puzzles, with a stamp that says so",
  puzzle: null,
  paths: [],
};

/** The cards of a genre: one for each tier, and one for its other pages. */
function genreCards(genre: Genre): LinkCard[] {
  const { name, sizes } = DAILY[genre];
  const alt = `A half-solved ${name} puzzle, stamped as a sample`;
  const tiers = Object.keys(TIERS) as Tier[];
  return [
    ...tiers.map((tier) => ({
      name: `${genre}-${tier}`,
      title: pageTitle(`${name} (${TIERS[tier]})`),
      alt,
      puzzle: { genre, tier, sizes: sizes[tier] },
      paths: [
        `/${genre}/:date/${tier}`,
        `/${genre}/:date/${tier}/replays/:play`,
      ],
    })),
    {
      name: genre,
      title: pageTitle(name),
      alt,
      puzzle: {
        genre,
        tier: null,
        sizes: [...new Set(tiers.flatMap((tier) => sizes[tier]))],
      },
      // Today's puzzles, those of a date, the archive, and free play with the
      // puzzles that it stores.
      paths: [`/${genre}`, `/${genre}/:page`, `/${genre}/puzzles/:puzzle`],
    },
  ];
}

export const LINK_CARDS: readonly LinkCard[] = [
  ...GENRES.flatMap(genreCards),
  SITE_CARD,
];
