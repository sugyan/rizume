import { describe, expect, it } from "vitest";
import { freePlaySearch, parseFreePlaySearch } from "./free-play-url";

describe("parseFreePlaySearch", () => {
  it("reads size, seed and difficulty", () => {
    expect(parseFreePlaySearch("?n=7&seed=123&difficulty=hard")).toEqual({
      n: 7,
      seed: 123n,
      difficulty: "hard",
    });
  });

  it("leaves the difficulty out when it is missing or unknown", () => {
    expect(parseFreePlaySearch("?n=8&seed=1")).toEqual({ n: 8, seed: 1n });
    expect(parseFreePlaySearch("?n=8&seed=1&difficulty=insane")).toEqual({
      n: 8,
      seed: 1n,
    });
  });

  it("accepts the full u64 seed range", () => {
    expect(parseFreePlaySearch("?n=4&seed=0")?.seed).toBe(0n);
    expect(parseFreePlaySearch("?n=4&seed=18446744073709551615")?.seed).toBe(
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
    expect(parseFreePlaySearch(search)).toBeNull();
  });
});

describe("freePlaySearch", () => {
  it("round-trips through parseFreePlaySearch", () => {
    const search = freePlaySearch(6, "42", "expert");
    expect(search).toBe("?n=6&seed=42&difficulty=expert");
    expect(parseFreePlaySearch(search)).toEqual({
      n: 6,
      seed: 42n,
      difficulty: "expert",
    });
  });

  it("omits a missing difficulty", () => {
    expect(freePlaySearch(5, "7", null)).toBe("?n=5&seed=7");
  });
});
