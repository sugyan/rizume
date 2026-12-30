import { describe, expect, it } from "vitest";
import tiersToml from "../../crates/gen/tiers.toml?raw";
import { en } from "../src/i18n/en";
import { GENRES } from "../src/routes";
import { DAILY, LINK_CARDS, TIERS } from "./cards";

/** The sizes of the daily boards, by the genre and the tier. */
function dailySizes(): Record<string, Record<string, number[]>> {
  const genres: Record<string, Record<string, number[]>> = {};
  for (const [, genre, tier, n, , other] of tiersToml.matchAll(
    /^\[([\w-]+)\.([\w-]+)\]\nn = (\d+)\n(every = .+n = (\d+) \}\n)?/gm,
  )) {
    (genres[genre] ??= {})[tier] = [n, other].flatMap((size) =>
      size === undefined ? [] : [Number(size)],
    );
  }
  return genres;
}

describe("the link cards", () => {
  it("name the genres and the tiers as the site does", () => {
    expect(
      Object.fromEntries(GENRES.map((genre) => [genre, DAILY[genre].name])),
    ).toEqual(en.genres);
    expect(TIERS).toEqual(en.tiers);
  });

  it("have the sizes of the daily puzzles", () => {
    expect(
      Object.fromEntries(GENRES.map((genre) => [genre, DAILY[genre].sizes])),
    ).toEqual(dailySizes());
  });

  it("put a daily puzzle's own card before its genre's, which fits too", () => {
    const paths = LINK_CARDS.map(({ path }) => path);
    for (const genre of GENRES) {
      const own = paths.indexOf(`/${genre}/:date/advanced*`);
      expect(own).toBeGreaterThanOrEqual(0);
      expect(own).toBeLessThan(paths.indexOf(`/${genre}*`));
    }
  });
});
