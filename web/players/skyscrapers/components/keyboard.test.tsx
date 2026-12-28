// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SkyscrapersEngine } from "../engine/types";
import type { GameAction, Puzzle } from "../state/types";
import { Player, type PlayerProps } from "./Player";
import "../../shared/test-setup";

const SOLUTION = [
  [1, 2, 3],
  [2, 3, 1],
  [3, 1, 2],
];

/** A puzzle whose top left cell is given. */
const puzzle: Puzzle = {
  n: 3,
  board: SOLUTION.map((row, r) =>
    row.map((value, c) => ({
      value: r + c === 0 ? value : null,
      given: r + c === 0,
      candidates: new Set<number>(),
    })),
  ),
  clues: {
    top: [3, null, 1],
    bottom: [null, 2, null],
    left: [3, null, null],
    right: [null, 2, null],
  },
};

const engine: SkyscrapersEngine = {
  generatePuzzle: () => Promise.reject(new Error("not used")),
  requestHint: () => Promise.resolve(null),
  randomSeed: () => 0n,
};

function setup(props: Partial<PlayerProps> = {}) {
  const reported: GameAction[] = [];
  const view = render(
    <>
      <Player
        puzzle={puzzle}
        solution={SOLUTION}
        engine={engine}
        onAction={(action) => reported.push(action)}
        {...props}
      />
      <button>outside</button>
    </>,
  );
  return { user: userEvent.setup(), reported, ...view };
}

const player = () => screen.getByRole("group", { name: "Skyscrapers" });
const button = (name: string) => screen.getByRole("button", { name });
const status = () => screen.getByRole("status");

function cellAt(row: number, col: number): HTMLElement {
  const name = new RegExp(`^R${row + 1}C${col + 1},`);
  return screen.getByRole("gridcell", { name });
}

/** What is in a cell, as its name says it. */
function content(row: number, col: number): string {
  const name = cellAt(row, col).getAttribute("aria-label")!;
  return name.split(";")[0].split(", ").slice(1).join(", ");
}

function isSelected(row: number, col: number): boolean {
  return cellAt(row, col).classList.contains("inset-ring-selected-ring");
}

/** Goes from the page into the player, and on to the board. */
async function tabToBoard(user: UserEvent) {
  for (let presses = 0; presses < 3; presses++) {
    await user.tab();
    if (document.activeElement?.role === "gridcell") return;
  }
  throw new Error("Tab does not lead to the board");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("playing by keyboard", () => {
  it("solves a puzzle from the first Tab to the last number", async () => {
    const onComplete = vi.fn();
    const { user, reported } = setup({ onComplete });
    await tabToBoard(user);
    // The first press only shows where the player is, as a click does.
    expect(isSelected(0, 0)).toBe(true);
    await user.keyboard("{ArrowRight}2{ArrowRight}3");
    await user.keyboard("{ArrowDown}1{ArrowLeft}3{ArrowLeft}2");
    await user.keyboard("{ArrowDown}3{ArrowRight}1{ArrowRight}");
    expect(onComplete).not.toHaveBeenCalled();
    await user.keyboard("2");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(status()).toHaveTextContent("Solved!");
    // The same actions as those of a game with the mouse.
    expect(new Set(reported.map(({ type }) => type))).toEqual(
      new Set(["SELECT_CELL", "SET_VALUE"]),
    );
  });

  it("has one stop for Tab on the board, at the cell that was selected last", async () => {
    const { user } = setup();
    await tabToBoard(user);
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(cellAt(1, 1)).toHaveFocus();
    // Past the number pad, whose keys work everywhere in the player.
    await user.tab();
    expect(button("Fill memo")).toHaveFocus();
    expect(isSelected(1, 1)).toBe(true);
    await user.tab({ shift: true });
    expect(cellAt(1, 1)).toHaveFocus();
    await user.keyboard("{Escape}");
    await user.tab();
    await user.tab({ shift: true });
    expect(cellAt(1, 1)).toHaveFocus();
    expect(isSelected(1, 1)).toBe(true);
    await user.tab({ shift: true });
    expect(player()).not.toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it("starts from the focus, or from where the player was, while no cell is selected", async () => {
    const { user, reported } = setup();
    // As a page gives it the focus.
    player().focus();
    await user.keyboard("{ArrowDown}");
    expect(cellAt(0, 0)).toHaveFocus();
    expect(isSelected(0, 0)).toBe(true);

    await user.keyboard("{ArrowDown}{Escape}");
    expect(isSelected(1, 0)).toBe(false);
    expect(cellAt(1, 0)).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(isSelected(1, 1)).toBe(true);

    await user.keyboard("{Escape}");
    button("Fill memo").focus();
    await user.keyboard("{ArrowLeft}");
    expect(isSelected(1, 1)).toBe(true);
    expect(cellAt(1, 1)).toHaveFocus();
    expect(reported.filter(({ type }) => type === "SELECT_CELL")).toEqual([
      { type: "SELECT_CELL", row: 0, col: 0 },
      { type: "SELECT_CELL", row: 1, col: 0 },
      { type: "SELECT_CELL", row: 1, col: 1 },
      { type: "SELECT_CELL", row: 1, col: 1 },
    ]);
  });

  it("stays on the board at its edges, and selects no cell again", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(2, 2));
    await user.keyboard("{ArrowDown}{ArrowRight}");
    expect(cellAt(2, 2)).toHaveFocus();
    expect(reported).toEqual([{ type: "SELECT_CELL", row: 2, col: 2 }]);
  });

  it("goes on in a cell that was clicked, and after a click that lets go of it", async () => {
    const { user } = setup();
    await user.click(cellAt(1, 1));
    expect(cellAt(1, 1)).toHaveFocus();
    await user.keyboard("3");
    expect(content(1, 1)).toBe("3");
    await user.click(cellAt(1, 1));
    expect(isSelected(1, 1)).toBe(false);
    expect(player()).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(isSelected(1, 1)).toBe(true);
  });

  it("goes on in the cell after a press of the number pad", async () => {
    const { user } = setup();
    await user.click(cellAt(1, 1));
    button("outside").focus();
    await user.click(screen.getAllByRole("button", { name: "3" })[0]);
    expect(content(1, 1)).toBe("3");
    expect(cellAt(1, 1)).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(content(1, 1)).toBe("empty");
  });

  it("shows on the number pad and in words that the number keys write memo marks", async () => {
    const { user } = setup();
    const numbers = () =>
      screen.getAllByRole("button", { name: "1" })[0].closest(".flex-wrap")!;
    await user.click(cellAt(1, 1));
    expect(status()).toBeEmptyDOMElement();
    await user.keyboard(" ");
    expect(status()).toHaveTextContent(/^The number keys write memo marks\./);
    expect(status().firstElementChild).not.toHaveClass("sr-only");
    expect(numbers()).toHaveClass("opacity-40");
    await user.keyboard("23");
    expect(content(1, 1)).toBe("empty, memo 2 3");
    await user.keyboard("2");
    expect(content(1, 1)).toBe("empty, memo 3");
    await user.keyboard("0");
    expect(content(1, 1)).toBe("empty");
    // Back as usual, which only a screen reader has to be told.
    await user.keyboard(" ");
    expect(status()).toHaveTextContent("The number keys enter numbers.");
    expect(status().firstElementChild).toHaveClass("sr-only");
    expect(numbers()).not.toHaveClass("opacity-40");
    await user.keyboard("2");
    expect(content(1, 1)).toBe("2");
  });

  it("leaves Space and Enter to a button that Tab led to", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(1, 1));
    await user.tab();
    expect(button("Fill memo")).toHaveFocus();
    await user.keyboard(" ");
    await user.keyboard("{Enter}");
    expect(reported.map(({ type }) => type)).toEqual([
      "SELECT_CELL",
      "FILL_ALL_CANDIDATES",
      "FILL_ALL_CANDIDATES",
    ]);
    expect(button("Fill memo")).toHaveFocus();
  });

  it("has Space for the board after a press with the mouse", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(1, 1));
    // Browsers don't mark a focus that comes with the mouse.
    const { matches } = Element.prototype;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (
      this: Element,
      selectors: string,
    ) {
      return selectors !== ":focus-visible" && matches.call(this, selectors);
    });
    await user.click(button("Fill memo"));
    expect(button("Fill memo")).toHaveFocus();
    await user.keyboard(" ");
    expect(reported.map(({ type }) => type)).toEqual([
      "SELECT_CELL",
      "FILL_ALL_CANDIDATES",
      "SET_INPUT_MODE",
    ]);
    expect(cellAt(1, 1)).toHaveFocus();
  });

  it("marks the cell that has the focus only while the keys are used", async () => {
    const { user } = setup();
    const isQuiet = () => player().hasAttribute("data-quiet");
    await user.click(cellAt(1, 1));
    expect(cellAt(1, 1)).toHaveFocus();
    expect(cellAt(1, 1)).toHaveClass("in-data-quiet:outline-none!");
    expect(isQuiet()).toBe(true);
    // Nothing else tells where the arrow keys go on from here.
    await user.keyboard("{Escape}");
    expect(cellAt(1, 1)).toHaveFocus();
    expect(isQuiet()).toBe(false);
    await user.click(button("Fill memo"));
    expect(isQuiet()).toBe(true);
  });

  it("takes a key that is held down as one press, but for the arrows", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(0, 1));
    await user.keyboard("{ArrowDown>2/} {2>3/}{ >2/}{Backspace>2/}");
    expect(content(2, 1)).toBe("empty");
    expect(reported.map(({ type }) => type)).toEqual([
      "SELECT_CELL",
      "SELECT_CELL",
      "SELECT_CELL",
      "SET_INPUT_MODE",
      "TOGGLE_CANDIDATE",
      "SET_INPUT_MODE",
      "CLEAR_CELL",
    ]);
  });

  it("leaves other keys to the browser", async () => {
    const seen: [string, boolean][] = [];
    const listen = (e: KeyboardEvent) => {
      if (e.key.length > 1 && e.key !== "Tab" && e.key !== "Escape") return;
      seen.push([e.key, e.defaultPrevented]);
    };
    window.addEventListener("keydown", listen);
    const { user } = setup();
    await user.click(cellAt(1, 1));
    await user.keyboard("{Control>}1{/Control}{Meta>}2{/Meta}{Alt>}3{/Alt}4");
    expect(content(1, 1)).toBe("empty");
    await user.keyboard("{Escape}{Escape}");
    await user.tab();
    window.removeEventListener("keydown", listen);
    expect(seen).toEqual([
      ["1", false],
      ["2", false],
      ["3", false],
      ["4", false],
      // The first one deselects the cell. Another one is for the page.
      ["Escape", true],
      ["Escape", false],
      ["Tab", false],
    ]);
  });

  it("takes no keys from outside of the player", async () => {
    const { user } = setup();
    await user.click(cellAt(1, 1));
    button("outside").focus();
    await user.keyboard("3{ArrowDown}");
    expect(content(1, 1)).toBe("empty");
    expect(isSelected(1, 1)).toBe(true);
    expect(button("outside")).toHaveFocus();
  });

  it("highlights a number while no cell is selected", async () => {
    const { user } = setup();
    player().focus();
    await user.keyboard("2");
    expect(button("Highlighting 2. Change highlight")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(button("Highlight a number")).toBeInTheDocument();
  });

  it("keeps the keys in the highlight picker while it is open", async () => {
    const { user } = setup();
    await user.click(cellAt(1, 1));
    const pill = button("Highlight a number");
    pill.focus();
    await user.keyboard("{Enter}");
    const picker = screen.getByRole("group", { name: "Highlight a number" });
    await user.keyboard("3{ArrowDown}");
    await user.tab();
    expect(within(picker).getByRole("button", { name: "1" })).toHaveFocus();
    await user.keyboard("3");
    expect(content(1, 1)).toBe("empty");
    // Escape closes only the picker, and then it is for the board again.
    await user.keyboard("{Escape}");
    expect(picker).not.toBeInTheDocument();
    expect(pill).toHaveFocus();
    expect(isSelected(1, 1)).toBe(true);

    await user.keyboard("{Enter}{Tab}{Tab}{Enter}");
    expect(button("Highlighting 2. Change highlight")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(isSelected(1, 1)).toBe(false);
  });

  it("tells how to play in the description of the board", () => {
    setup();
    expect(screen.getByRole("grid")).toHaveAccessibleDescription(
      /^Click the board, or go to it with Tab/,
    );
  });
});
