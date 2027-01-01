import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DIFFICULTIES } from "../../players/shared/difficulty";
import type { Preset } from "../../players/shared/preset";
import {
  fits,
  keepKind,
  lastKind,
  parseSearch,
  searchFor,
  settleAmong,
  type Kind,
} from "./kind";

const HARD: Kind = { n: 7, style: null, difficulty: "hard" };

describe("settleAmong", () => {
  const PRESETS: Preset[] = [
    { tier: "beginner", size: 6, difficulty: "easy" },
    { tier: "advanced", size: 8, difficulty: "hard" },
  ];
  const settle = settleAmong([6, 8, 10], PRESETS);

  it("starts with the first puzzle that the form recommends", () => {
    expect(settle({})).toEqual({
      kind: { n: 6, style: null, difficulty: "easy" },
      offer: {
        presets: PRESETS,
        sizes: [6, 8, 10],
        styles: [],
        difficulties: DIFFICULTIES,
      },
    });
  });

  it("keeps what there is, and any difficulty", () => {
    expect(settle({ n: 10, style: null, difficulty: null }).kind).toEqual({
      n: 10,
      style: null,
      difficulty: null,
    });
  });

  it.each([
    [1, 6],
    [7, 6],
    [9, 8],
    [99, 10],
  ])("has the nearest size to %i, which is %i", (wanted, n) => {
    expect(settle({ n: wanted }).kind.n).toBe(n);
  });
});

describe("fits", () => {
  it("is for a puzzle with all that was asked for", () => {
    expect(fits(HARD, HARD)).toBe(true);
    expect(fits(HARD, { ...HARD, difficulty: null })).toBe(true);
    expect(fits(HARD, { ...HARD, difficulty: "easy" })).toBe(false);
    expect(fits(HARD, { ...HARD, n: 8 })).toBe(false);
    expect(
      fits({ ...HARD, style: "mixed" }, { ...HARD, style: "classic" }),
    ).toBe(false);
  });

  it("is not for an unrated puzzle where a difficulty was asked for", () => {
    const unrated = { ...HARD, difficulty: null };
    expect(fits(unrated, HARD)).toBe(false);
    expect(fits(unrated, unrated)).toBe(true);
  });
});

describe("parseSearch", () => {
  it("reads size, difficulty and seed", () => {
    expect(
      parseSearch("skyscrapers", "?n=7&seed=0123&difficulty=hard"),
    ).toEqual({ kind: HARD, seed: 123n });
  });

  it("reads a style too, and another name for the size, of a game of guchopa", () => {
    expect(
      parseSearch(
        "guchopa-2",
        "?size=6&difficulty=hard&style=sign-heavy&seed=1",
      ),
    ).toEqual({
      kind: { n: 6, style: "sign-heavy", difficulty: "hard" },
      seed: 1n,
    });
  });

  it("leaves out a difficulty and a style that there aren't", () => {
    const plain = { kind: { n: 8, style: null, difficulty: null }, seed: 1n };
    expect(parseSearch("zebra-loop", "?n=8&seed=1")).toEqual(plain);
    expect(
      parseSearch("zebra-loop", "?n=8&seed=1&difficulty=insane&style=mixed"),
    ).toEqual(plain);
    expect(parseSearch("guchopa-3", "?size=8&seed=1&style=toString")).toEqual(
      plain,
    );
  });

  it.each([
    "",
    "?seed=1",
    "?n=7",
    "?n=0&seed=1",
    "?n=100&seed=1",
    "?n=7.5&seed=1",
    "?size=7&seed=1",
    "?n=7&seed=",
    "?n=7&seed=-1",
    "?n=7&seed=0x10",
    "?n=7&seed=1e3",
    "?n=7&seed=18446744073709551616",
  ])("names no puzzle in %j", (search) => {
    expect(parseSearch("skyscrapers", search)).toBeNull();
  });
});

describe("searchFor", () => {
  it.each([
    ["skyscrapers", "?n=6&difficulty=expert&seed=42"],
    ["zebra-loop", "?n=10&seed=18446744073709551615"],
    ["guchopa-2", "?size=6&style=mixed&difficulty=hard&seed=0"],
    ["guchopa-3", "?size=9&style=classic&seed=7"],
  ] as const)("writes for %s what parseSearch reads, %s", (genre, search) => {
    const recipe = parseSearch(genre, search);
    expect(recipe && searchFor(genre, recipe)).toBe(search);
  });
});

describe("lastKind", () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is what the visitor asked this genre for last", () => {
    const mixed: Kind = { n: 8, style: "mixed", difficulty: null };
    expect(lastKind("skyscrapers")).toBeNull();
    keepKind("skyscrapers", { ...HARD, n: 4 });
    keepKind("skyscrapers", HARD);
    keepKind("guchopa-2", mixed);
    expect(lastKind("skyscrapers")).toEqual(HARD);
    expect(lastKind("guchopa-2")).toEqual(mixed);
    expect(lastKind("guchopa-3")).toBeNull();
  });

  it("is nothing where the browser keeps nothing", () => {
    vi.stubGlobal("sessionStorage", undefined);
    keepKind("skyscrapers", HARD);
    expect(lastKind("skyscrapers")).toBeNull();
  });
});
