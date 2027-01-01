import { describe, expect, it } from "vitest";
import tiersToml from "../../crates/gen/tiers.toml?raw";
import { en } from "../src/i18n/en";
import {
  dailyPath,
  freePlayPath,
  GENRES,
  puzzlePath,
  replayPath,
} from "../src/routes";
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

  it("go to their own pages, by rules of which one fits a page at most", () => {
    const rules = LINK_CARDS.flatMap(({ name, paths }) =>
      paths.map((path) => ({
        name,
        // A placeholder, such as ":date", stands for one part of a path.
        fits: new RegExp(`^${path.replace(/:\w+/g, "[^/]+")}$`),
      })),
    );
    const cards = (path: string) =>
      rules.filter(({ fits }) => fits.test(path)).map(({ name }) => name);

    const date = "2026-12-30";
    for (const genre of GENRES) {
      for (const page of ["", `/${date}`, "/archive"]) {
        expect(cards(`/${genre}${page}`)).toEqual([genre]);
      }
      for (const page of [freePlayPath(genre), puzzlePath(genre, "a-1")]) {
        expect(cards(page)).toEqual([genre]);
      }
      for (const tier of Object.keys(TIERS)) {
        const own = [`${genre}-${tier}`];
        expect(cards(dailyPath(genre, date, tier))).toEqual(own);
        expect(cards(replayPath({ genre, date, tier, id: "a-1" }))).toEqual(
          own,
        );
      }
    }
    for (const path of ["/", "/me", "/players/a-1"]) {
      expect(cards(path)).toEqual([]);
    }
  });
});
