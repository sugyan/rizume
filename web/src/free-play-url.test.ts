import { describe, expect, it } from "vitest";
import {
  guchopaSearch,
  parseGuchopaSearch,
  parseSkyscrapersSearch,
  parseZebraLoopSearch,
  skyscrapersSearch,
  zebraLoopSearch,
} from "./free-play-url";

describe("parseSkyscrapersSearch", () => {
  it("reads size, seed and difficulty", () => {
    expect(parseSkyscrapersSearch("?n=7&seed=123&difficulty=hard")).toEqual({
      n: 7,
      seed: 123n,
      difficulty: "hard",
    });
  });

  it("leaves the difficulty out when it is missing or unknown", () => {
    expect(parseSkyscrapersSearch("?n=8&seed=1")).toEqual({ n: 8, seed: 1n });
    expect(parseSkyscrapersSearch("?n=8&seed=1&difficulty=insane")).toEqual({
      n: 8,
      seed: 1n,
    });
  });

  it("accepts the full u64 seed range", () => {
    expect(parseSkyscrapersSearch("?n=4&seed=0")?.seed).toBe(0n);
    expect(parseSkyscrapersSearch("?n=4&seed=18446744073709551615")?.seed).toBe(
      2n ** 64n - 1n,
    );
  });

  it.each([
    "",
    "?seed=1",
    "?n=7",
    "?n=3&seed=1",
    "?n=9&seed=1",
    "?n=7.5&seed=1",
    "?n=7&seed=",
    "?n=7&seed=-1",
    "?n=7&seed=0x10",
    "?n=7&seed=1e3",
    "?n=7&seed=18446744073709551616",
  ])("rejects %j", (search) => {
    expect(parseSkyscrapersSearch(search)).toBeNull();
  });
});

describe("skyscrapersSearch", () => {
  it("round-trips through parseSkyscrapersSearch", () => {
    const search = skyscrapersSearch(6, "42", "expert");
    expect(search).toBe("?n=6&seed=42&difficulty=expert");
    expect(parseSkyscrapersSearch(search)).toEqual({
      n: 6,
      seed: 42n,
      difficulty: "expert",
    });
  });

  it("omits a missing difficulty", () => {
    expect(skyscrapersSearch(5, "7", null)).toBe("?n=5&seed=7");
  });
});

describe("parseGuchopaSearch", () => {
  it("reads size, difficulty, style and seed", () => {
    expect(
      parseGuchopaSearch("?size=6&difficulty=hard&style=sign-heavy&seed=0123"),
    ).toEqual({
      rules: { hands: 2 },
      size: 6,
      difficulty: "hard",
      style: "sign-heavy",
      seed: "123",
    });
  });

  it("leaves the difficulty and the style out when missing or unknown", () => {
    const plain = { rules: { hands: 2 }, size: 8, seed: "1" };
    expect(parseGuchopaSearch("?size=8&seed=1")).toEqual(plain);
    expect(
      parseGuchopaSearch("?size=8&seed=1&difficulty=insane&style=toString"),
    ).toEqual(plain);
  });

  it.each([
    "",
    "?seed=1",
    "?size=6",
    "?size=0&seed=1",
    "?size=6.5&seed=1",
    "?size=100&seed=1",
    "?size=6&seed=-1",
    "?size=6&seed=18446744073709551616",
    "?n=6&seed=1",
  ])("rejects %j", (search) => {
    expect(parseGuchopaSearch(search)).toBeNull();
  });
});

describe("guchopaSearch", () => {
  it.each([
    "?size=6&difficulty=hard&style=mixed&seed=18446744073709551615",
    "?size=4&seed=0",
    "?hands=3&size=9&seed=7",
  ])("writes %s as parseGuchopaSearch reads it", (search) => {
    const request = parseGuchopaSearch(search);
    expect(request && guchopaSearch(request)).toBe(search);
  });
});

describe("parseZebraLoopSearch", () => {
  it("reads size, seed and difficulty as zebraLoopSearch writes them", () => {
    const search = zebraLoopSearch(10, "18446744073709551615", "expert");
    expect(search).toBe("?n=10&seed=18446744073709551615&difficulty=expert");
    expect(parseZebraLoopSearch(search)).toEqual({
      n: 10,
      seed: 2n ** 64n - 1n,
      difficulty: "expert",
    });
  });

  it("leaves the difficulty out when it is missing or unknown", () => {
    const plain = { n: 6, seed: 1n };
    expect(parseZebraLoopSearch("?n=6&seed=1")).toEqual(plain);
    expect(parseZebraLoopSearch("?n=6&seed=1&difficulty=insane")).toEqual(
      plain,
    );
  });

  it.each([
    "",
    "?n=8",
    "?seed=1",
    "?n=7&seed=1",
    "?n=8.0&seed=1",
    "?n=8&seed=-1",
    "?n=8&seed=18446744073709551616",
  ])("rejects %j", (search) => {
    expect(parseZebraLoopSearch(search)).toBeNull();
  });
});
