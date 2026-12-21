import { describe, expect, it } from "vitest";
import {
  cluesOf,
  EXAMPLE_BOARD,
  EXAMPLE_ROW,
  visibility,
  visibleCount,
} from "./example";

describe("visibleCount", () => {
  it("counts each building taller than all before it", () => {
    expect(visibleCount([2, 1, 4, 3])).toBe(2);
    expect(visibleCount([1, 2, 3, 4])).toBe(4);
    expect(visibleCount([4, 3, 2, 1])).toBe(1);
  });
});

describe("visibility", () => {
  it("marks the buildings that can be seen", () => {
    expect(visibility([2, 1, 4, 3])).toEqual([true, false, true, false]);
  });
});

describe("EXAMPLE_BOARD", () => {
  it("is a Latin square", () => {
    const n = EXAMPLE_BOARD.length;
    const all = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = 0; i < n; i++) {
      expect([...EXAMPLE_BOARD[i]].sort()).toEqual(all);
      expect(EXAMPLE_BOARD.map((row) => row[i]).sort()).toEqual(all);
    }
  });

  it("has the clues worked out by hand", () => {
    expect(cluesOf(EXAMPLE_BOARD)).toEqual({
      top: [1, 2, 2, 3],
      bottom: [2, 1, 3, 2],
      left: [1, 2, 4, 2],
      right: [4, 2, 1, 2],
    });
  });

  it("draws 2 1 4 3 from the side", () => {
    expect(EXAMPLE_BOARD[EXAMPLE_ROW]).toEqual([2, 1, 4, 3]);
  });
});
