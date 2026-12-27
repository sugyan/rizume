import { violations } from "../../players/guchopa";
import { describe, expect, it } from "vitest";
import * as threeHands from "./guchopa-3-example";
import * as twoHands from "./guchopa-2-example";

describe.each([
  ["guchopa-2", twoHands],
  ["guchopa-3", threeHands],
])("the SOLUTION for %s", (_, { PUZZLE, SOLUTION }) => {
  it("is a full board that keeps the rules and the puzzle's signs", () => {
    expect(SOLUTION.flat()).not.toContain(null);
    expect(violations(PUZZLE, SOLUTION)).toEqual([]);
  });

  it("holds the hands that the puzzle gives", () => {
    const given = PUZZLE.givens.map((row, r) =>
      row.map((hand, c) => (hand === null ? null : SOLUTION[r][c])),
    );
    expect(given).toEqual(PUZZLE.givens);
  });
});
