// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { hintFrames } from "../hint/frames";
import { defaultMessages } from "../messages";
import { letterSymbols } from "../symbols/letters";
import { sampleSteps, type SampleStep } from "../testing/steps";
import { threeHandSampleSteps } from "../testing/three-hand-samples";
import { HintText } from "./HintText";
import "../../shared/test-setup";

/** Shows a part of a hint, counted from 0, with letters for the hands. */
function setup({ fixture, cells, step }: SampleStep, part: number) {
  const frame = hintFrames(step, {
    puzzle: fixture.puzzle,
    cells,
    symbols: letterSymbols,
    messages: defaultMessages,
  })[part];
  if (frame === undefined) throw new Error("no such part");
  return render(<HintText frame={frame} symbols={letterSymbols} />);
}

describe("a part of a hint", () => {
  it("lists what blocks the other cells", () => {
    setup(sampleSteps.lastOne, 1);
    const items = screen
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(items).toEqual([
      "Not in row 1: that would break the =\u00a0sign between rows 2 and 3.",
      "Not in row 4: rows 3 to 5 would then be paper three times in a row.",
      "Not in row 6: that would break the =\u00a0sign between rows 2 and 3.",
    ]);
  });

  it("draws the completions of a line as rows of hands and marks where they agree", () => {
    const { container } = setup(sampleSteps.lineEnumeration, 1);
    const rows = screen.getAllByRole("img");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveAccessibleName(
      "paper, rock, rock, paper, rock, rock, paper, paper",
    );
    expect(rows[0]).toHaveTextContent("PRRPRRPP");
    for (const row of rows) {
      const slots = [...row.children];
      expect(slots).toHaveLength(8);
      const marked = (attribute: string) =>
        slots.flatMap((slot, position) =>
          slot.hasAttribute(attribute) ? [position] : [],
        );
      expect(marked("data-placed")).toEqual([1, 4]);
      expect(marked("data-agreeing")).toEqual([0, 2, 3]);
      expect(marked("data-compared")).toEqual([]);
    }
    expect(container.querySelector(".guchopa-hint-completions")).toHaveStyle({
      "--guchopa-n": "8",
    });
  });

  it("marks the two cells that a text about completions compares", () => {
    const marked = (row: Element | undefined, attribute: string) =>
      [...(row?.children ?? [])].flatMap((slot, position) =>
        slot.hasAttribute(attribute) ? [position] : [],
      );
    // The ways to complete the line of a side, which agree in no cell.
    const side = setup(sampleSteps.rectangleCounts, 4);
    const ofSide = screen.getAllByRole("img");
    expect(ofSide.map((row) => row.textContent)).toEqual(["RRPPRP", "PPRRPR"]);
    for (const row of ofSide) {
      expect(marked(row, "data-compared")).toEqual([0, 3]);
      expect(marked(row, "data-agreeing")).toEqual([]);
    }
    side.unmount();

    // The ways that are left in the end, with the cell in which they agree.
    setup(sampleSteps.rectangleCounts, 6);
    const left = screen.getAllByRole("img");
    expect(left).toHaveLength(3);
    for (const row of left) {
      expect(marked(row, "data-compared")).toEqual([3, 4]);
      expect(marked(row, "data-agreeing")).toEqual([5]);
      expect(marked(row, "data-placed")).toEqual([2]);
    }
  });

  it("draws the ways to place a hand, with the cells that stay open", () => {
    setup(threeHandSampleSteps.threeHandFitThree, 2);
    const rows = screen.getAllByRole("img");
    expect(rows.map((item) => item.getAttribute("aria-label"))).toEqual([
      "rock in rows 3, 4 and 9",
      "rock in rows 3, 5 and 9",
      "rock in rows 4, 5 and 9",
    ]);
    const [first] = rows;
    expect(first).toHaveTextContent("SPRRSSPR");
    const slots = [...(first?.children ?? [])];
    expect(slots).toHaveLength(9);
    // The fifth cell of the column holds no rock this way.
    expect(slots[4]).toBeEmptyDOMElement();
    expect(
      slots.flatMap((slot, at) =>
        slot.hasAttribute("data-placed") ? [at] : [],
      ),
    ).toEqual([0, 1, 5, 6, 7]);
  });

  it("draws the groups of a line with their ways, the counts and what became of each", () => {
    const { container } = setup(threeHandSampleSteps.threeLineCountPlaces, 4);
    const groups = screen.getAllByRole("group");
    expect(groups.map((group) => group.getAttribute("aria-label"))).toEqual([
      "Column 1",
      "Columns 3–4",
      "Column 5",
      "Column 6",
    ]);
    const [, pair] = groups;
    if (pair === undefined) throw new Error("there is no second group");
    const ways = within(pair).getAllByRole("img");
    expect(
      ways.map((way) => [way.getAttribute("data-status"), way.textContent]),
    ).toEqual([
      ["refuted", "RR0"],
      ["out", "PP0"],
      ["possible", "SS2"],
    ]);
    // Whoever hears the panel is told the same.
    expect(ways.map((way) => way.getAttribute("aria-label"))).toEqual([
      "rock, rock: 0 scissors, ruled out",
      "paper, paper: 0 scissors, out from the start",
      "scissors, scissors: 2 scissors, possible",
    ]);
    // The hand that is counted stands out from the others.
    const slots = [
      ...container.querySelectorAll(".guchopa-hint-way > .guchopa-hint-slot"),
    ];
    for (const slot of slots) {
      expect(slot.hasAttribute("data-placed")).toBe(slot.textContent !== "S");
    }
  });
});
