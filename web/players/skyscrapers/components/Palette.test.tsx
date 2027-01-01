// @vitest-environment happy-dom
/* The buttons under the board, as they work in the player. */
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { HintResult, SkyscrapersEngine } from "../engine/types";
import {
  auto,
  button,
  cellAt,
  content,
  isSelected,
  setup,
  status,
} from "../testing/play";
import "../../shared/test-setup";

/** The buttons of a row that are pressed in, or that can do nothing. */
function row(name: string, state: "pressed" | "disabled"): string[] {
  return within(screen.getByRole("group", { name }))
    .getAllByRole("button")
    .filter((key) => key.getAttribute(`aria-${state}`) === "true")
    .map(
      (key) => key.getAttribute("aria-label") ?? key.firstChild!.textContent!,
    );
}

/** The cells that are marked for having the highlighted number, and for its notes. */
function highlighted(): { numbers: string[]; notes: string[] } {
  const names = (fill: string) =>
    screen
      .getAllByRole("gridcell")
      .filter((cell) => cell.classList.contains(fill))
      .map((cell) => cell.getAttribute("aria-label")!.slice(0, 4));
  return { numbers: names("bg-highlight"), notes: names("bg-highlight-bg") };
}

describe("the numbers", () => {
  it("go into the selected cell, one for another, and come out again", async () => {
    const { user } = setup();
    await user.click(cellAt(0, 1));
    expect(row("Numbers", "pressed")).toEqual([]);
    expect(row("Numbers", "disabled")).toEqual(["Erase"]);
    await user.click(button("2"));
    expect(content(0, 1)).toBe("2");
    expect(row("Numbers", "pressed")).toEqual(["2"]);
    expect(row("Numbers", "disabled")).toEqual([]);
    await user.click(button("3"));
    expect(content(0, 1)).toBe("3");
    await user.click(button("3"));
    expect(content(0, 1)).toBe("empty");
    // Every press was a step of its own.
    for (const before of ["3", "2", "empty"]) {
      await user.click(button("Undo"));
      expect(content(0, 1)).toBe(before);
    }
  });

  it("stay as they are on a solved board, which Undo takes a step back", async () => {
    const onComplete = vi.fn();
    const { user, reported } = setup({ onComplete });
    for (const [r, c, value] of [
      [0, 1, 2],
      [0, 2, 3],
      [1, 0, 2],
      [1, 1, 3],
      [1, 2, 1],
      [2, 0, 3],
      [2, 1, 1],
      [2, 2, 2],
    ]) {
      await user.click(cellAt(r, c));
      await user.click(button(`${value}`));
    }
    expect(onComplete).toHaveBeenCalledTimes(1);
    reported.length = 0;
    // As a second press by accident.
    await user.click(button("2"));
    await user.keyboard("1{Backspace}");
    expect(content(2, 2)).toBe("2");
    expect(reported).toEqual([]);
    expect(row("Numbers", "disabled")).toEqual(["1", "2", "3", "Erase"]);
    expect(status()).toHaveTextContent("Solved!");
    await user.click(button("Undo"));
    expect(content(2, 2)).toBe("empty");
    await user.click(button("2"));
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
});

describe("the notes", () => {
  it("are written and taken out without anything to switch", async () => {
    const { user } = setup();
    await user.click(cellAt(0, 1));
    await user.click(button("Note 2"));
    await user.click(button("Note 3"));
    expect(content(0, 1)).toBe("empty, candidates 2 3");
    expect(row("Notes", "pressed")).toEqual(["Note 2", "Note 3"]);
    expect(row("Numbers", "pressed")).toEqual([]);
    await user.click(button("Note 2"));
    expect(content(0, 1)).toBe("empty, candidates 3");
    await user.click(button("3"));
    expect(content(0, 1)).toBe("3");
    expect(row("Notes", "pressed")).toEqual([]);
    await user.click(button("Undo"));
    await user.click(button("Erase"));
    expect(content(0, 1)).toBe("empty");
  });
});

describe("a press that can do nothing", () => {
  it("says why, until something else happens", async () => {
    const { user, reported } = setup();
    const refuse = async (name: string, why: string) => {
      const before = reported.length;
      expect(button(name)).toHaveAccessibleDescription(why);
      await user.click(button(name));
      expect(status()).toHaveTextContent(why);
      expect(reported).toHaveLength(before);
    };
    await refuse("2", "Select a cell first.");
    await refuse("Erase", "Select a cell first.");
    await user.click(cellAt(0, 0));
    expect(status()).toBeEmptyDOMElement();
    await refuse("2", "This number is given and cannot be changed.");
    await refuse("Note 2", "This number is given and cannot be changed.");
    await user.click(cellAt(0, 1));
    await refuse("Erase", "There is nothing to erase in this cell.");
    await user.click(button("2"));
    expect(status()).toBeEmptyDOMElement();
    await refuse("Note 3", "Only an empty cell can have notes.");

    await user.click(auto());
    expect(status()).toBeEmptyDOMElement();
    await user.click(cellAt(0, 2));
    await refuse("Note 1", "The row or the column has a 1 already.");
    await refuse("Note 3", "3 is the only candidate left here.");
    await user.click(button("Check"));
    expect(status()).toHaveTextContent("No mistakes so far.");
  });

  it("says it again to a screen reader when it is repeated", async () => {
    const { user } = setup();
    await user.keyboard("{Tab}{Shift>}2{/Shift}");
    const first = status().firstElementChild;
    expect(first).toHaveTextContent("This number is given");
    await user.keyboard("2");
    expect(status()).toHaveTextContent("This number is given");
    expect(status().firstElementChild).not.toBe(first);
  });

  it("brings the answer into view, and then the cell", async () => {
    const { user } = setup();
    await user.click(cellAt(0, 0));
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    await user.click(button("2"));
    expect(scroll.mock.instances).toEqual([status(), cellAt(0, 0)]);
    scroll.mockRestore();
  });
});

describe("the highlight", () => {
  it("is there for a number that no cell has yet, with a cell selected or not", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(1, 1));
    await user.click(button("Note 2"));
    reported.length = 0;
    await user.click(button("Highlight 2"));
    expect(row("Highlight", "pressed")).toEqual(["Highlight 2"]);
    expect(highlighted()).toEqual({ numbers: [], notes: ["R2C2"] });
    expect(isSelected(1, 1)).toBe(true);
    await user.click(button("Highlight 1"));
    expect(highlighted()).toEqual({ numbers: ["R1C1"], notes: [] });
    await user.click(button("Highlight 1"));
    expect(highlighted()).toEqual({ numbers: [], notes: [] });
    // It is nothing in the game.
    expect(reported).toEqual([]);
  });

  it("comes with a press on a number on the board, and goes with the next one", async () => {
    const { user } = setup();
    await user.click(cellAt(0, 0));
    expect(row("Highlight", "pressed")).toEqual(["Highlight 1"]);
    await user.click(cellAt(0, 0));
    expect(isSelected(0, 0)).toBe(false);
    expect(row("Highlight", "pressed")).toEqual([]);

    // It stays while the game goes on in empty cells, and with the buttons.
    await user.click(cellAt(0, 0));
    await user.click(cellAt(0, 1));
    await user.click(button("2"));
    await user.click(button("Undo"));
    expect(row("Highlight", "pressed")).toEqual(["Highlight 1"]);
    // Another one that was asked for since is not that of the cell.
    await user.click(cellAt(0, 0));
    await user.click(button("Highlight 3"));
    await user.click(cellAt(0, 0));
    expect(row("Highlight", "pressed")).toEqual(["Highlight 3"]);
  });

  it("does not follow the arrow keys", async () => {
    const { user } = setup();
    await user.click(cellAt(0, 1));
    await user.keyboard("{ArrowLeft}");
    expect(isSelected(0, 0)).toBe(true);
    expect(row("Highlight", "pressed")).toEqual([]);
  });

  it("gives way to a hint, which marks cells of its own", async () => {
    const hint: HintResult = {
      step: {
        technique: "naked-singles",
        actions: [{ kind: "place", row: 1, col: 1, value: 3 }],
        reason: { kind: "single-candidate", row: 1, col: 1 },
      },
      candidates: [1, 2, 3].map(() => [[1], [3], [2]]),
    };
    const engine: SkyscrapersEngine = {
      generatePuzzle: () => Promise.reject(new Error("not used")),
      requestHint: () => Promise.resolve(hint),
      randomSeed: () => 0n,
    };
    const { user } = setup({ engine });
    await user.click(button("Highlight 1"));
    await user.click(button("Hint"));
    await screen.findByRole("region", { name: "Hint" });
    expect(row("Highlight", "pressed")).toEqual([]);
  });

  it("has a description of how many of the number are left", async () => {
    const { user } = setup();
    const left = (value: number) => button(`Highlight ${value}`);
    expect(left(1)).toHaveAccessibleDescription("2 left");
    expect(left(2)).toHaveAccessibleDescription("3 left");
    // One in every cell of a row is as many as there are, right or wrong.
    for (const col of [0, 1, 2]) {
      await user.click(cellAt(1, col));
      await user.click(button("2"));
    }
    expect(left(2)).toHaveAccessibleDescription("All on the board");
    await user.click(cellAt(2, 0));
    await user.click(button("2"));
    expect(left(2)).toHaveAccessibleDescription("All on the board");
  });
});

describe("automatic candidates", () => {
  it("show what the rows and columns leave, and take notes out of it", async () => {
    const onAutoCandidatesChange = vi.fn();
    const { user, reported } = setup({ onAutoCandidatesChange });
    expect(auto()).not.toBeChecked();
    await user.click(cellAt(0, 1));
    await user.click(auto());
    expect(auto()).toBeChecked();
    expect(onAutoCandidatesChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(reported.at(-1)).toEqual({ type: "SET_AUTO_CANDIDATES", on: true });
    expect(content(0, 1)).toBe("empty, candidates 2 3");
    expect(content(1, 1)).toBe("empty, candidates 1 2 3");
    expect(row("Notes", "pressed")).toEqual(["Note 2", "Note 3"]);
    await user.click(button("Note 3"));
    expect(content(0, 1)).toBe("empty, candidates 2");
    await user.click(auto());
    expect(onAutoCandidatesChange).toHaveBeenLastCalledWith(false);
    expect(content(1, 1)).toBe("empty");
  });

  it("are on from the start if the host says so", () => {
    setup({ autoCandidates: true });
    expect(auto()).toBeChecked();
    expect(content(0, 1)).toBe("empty, candidates 2 3");
  });

  it("let a double tap enter the only one that is left", async () => {
    const { user } = setup({ autoCandidates: true });
    await user.click(cellAt(0, 1));
    await user.click(button("2"));
    await user.dblClick(cellAt(0, 2));
    expect(content(0, 2)).toBe("3");
    expect(isSelected(0, 2)).toBe(true);
    // Two are left here.
    await user.dblClick(cellAt(1, 0));
    expect(content(1, 0)).toBe("empty, candidates 2 3");
  });
});
