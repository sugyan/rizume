import { describe, expect, it } from "vitest";
import { DIFFICULTIES, normalizeDifficultyParam } from "./difficulty";

describe("normalizeDifficultyParam", () => {
  it("takes every difficulty, in any case", () => {
    for (const difficulty of DIFFICULTIES) {
      expect(normalizeDifficultyParam(difficulty)).toBe(difficulty);
      expect(normalizeDifficultyParam(difficulty.toUpperCase())).toBe(
        difficulty,
      );
    }
  });

  it("gives undefined for anything else", () => {
    for (const raw of [undefined, null, "", "extreme", " easy"]) {
      expect(normalizeDifficultyParam(raw)).toBeUndefined();
    }
  });
});
