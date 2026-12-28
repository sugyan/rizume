import { describe, expect, test } from "vitest";
import { MAX_SEED } from "../../shared/seed";
import { isSeed, parseSeed, randomSeed } from "./seed";

describe("isSeed", () => {
  test("accepts every u64 in canonical decimal form", () => {
    for (const seed of [
      "0",
      "7",
      "42",
      "9999999999999999999",
      "18446744073709551614",
      MAX_SEED.toString(),
    ]) {
      expect(isSeed(seed), seed).toBe(true);
    }
  });

  test("rejects everything else", () => {
    const rejected = [
      "",
      " 1",
      "1 ",
      "01",
      "00",
      "-1",
      "+1",
      "1.0",
      "1e3",
      "0x10",
      "１２",
      "abc",
      "18446744073709551616",
      "99999999999999999999",
      "100000000000000000000",
    ];
    for (const seed of rejected) {
      expect(isSeed(seed), JSON.stringify(seed)).toBe(false);
    }
  });
});

describe("parseSeed", () => {
  test("normalises what a person types", () => {
    expect(parseSeed("42")).toBe("42");
    expect(parseSeed("  0042\n")).toBe("42");
    expect(parseSeed("000")).toBe("0");
    expect(parseSeed("seed")).toBeNull();
  });
});

describe("randomSeed", () => {
  test("returns seeds in that form", () => {
    for (let i = 0; i < 20; i++) {
      const seed = randomSeed();
      expect(isSeed(seed), seed).toBe(true);
    }
  });
});
