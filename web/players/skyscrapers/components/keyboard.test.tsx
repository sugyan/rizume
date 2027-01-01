// @vitest-environment happy-dom
import { fireEvent, screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  auto,
  button,
  cellAt,
  content,
  isSelected,
  player,
  setup,
  status,
} from "../testing/play";
import "../../shared/test-setup";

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
    // Past the buttons of the numbers, whose keys work everywhere in the player.
    await user.tab();
    expect(auto()).toHaveFocus();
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
    auto().focus();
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

  it("goes on in the cell after a press of a button for it", async () => {
    const { user } = setup();
    await user.click(cellAt(1, 1));
    for (const [name, after] of [
      ["Note 2", "empty, candidates 2"],
      ["Highlight 1", "empty, candidates 2"],
      ["3", "3"],
      ["Erase", "empty"],
      // It does nothing here.
      ["Erase", "empty"],
    ]) {
      button("outside").focus();
      await user.click(button(name));
      expect(content(1, 1)).toBe(after);
      expect(cellAt(1, 1)).toHaveFocus();
    }
    await user.keyboard("3");
    expect(content(1, 1)).toBe("3");
  });

  it("writes notes with Shift, whatever that makes of the key", async () => {
    const { user } = setup();
    await user.click(cellAt(1, 1));
    await user.keyboard("{Shift>}23{/Shift}");
    expect(content(1, 1)).toBe("empty, candidates 2 3");
    // As on an English keyboard.
    fireEvent.keyDown(cellAt(1, 1), {
      key: "@",
      code: "Digit2",
      shiftKey: true,
    });
    expect(content(1, 1)).toBe("empty, candidates 3");
    // On a French one the digits need Shift, and the key alone enters the number.
    fireEvent.keyDown(cellAt(1, 1), { key: "é", code: "Digit2" });
    expect(content(1, 1)).toBe("2");
    fireEvent.keyDown(cellAt(1, 1), { key: "à", code: "Digit0" });
    expect(content(1, 1)).toBe("empty");
    await user.keyboard("{Shift>}1{/Shift}{Backspace}");
    expect(content(1, 1)).toBe("empty");
  });

  it("takes a number back that the cell has already", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(1, 1));
    await user.keyboard("232");
    expect(content(1, 1)).toBe("2");
    // No note goes with a number.
    await user.keyboard("{Shift>}2{/Shift}");
    expect(content(1, 1)).toBe("2");
    await user.keyboard("2");
    expect(content(1, 1)).toBe("empty");
    expect(reported.map(({ type }) => type)).toEqual([
      "SELECT_CELL",
      "SET_VALUE",
      "SET_VALUE",
      "SET_VALUE",
      "CLEAR_CELL",
    ]);
  });

  it("leaves Space and Enter to what Tab led to", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(1, 1));
    await user.tab();
    expect(auto()).toHaveFocus();
    await user.keyboard(" ");
    await user.keyboard("{Enter}");
    expect(reported).toEqual([
      { type: "SELECT_CELL", row: 1, col: 1 },
      { type: "SET_AUTO_CANDIDATES", on: true },
      { type: "SET_AUTO_CANDIDATES", on: false },
    ]);
    expect(auto()).toHaveFocus();
    // The other keys are for the board from there, too.
    await user.keyboard("3");
    expect(content(1, 1)).toBe("3");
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
    await user.click(button("Highlight 1"));
    expect(isQuiet()).toBe(true);
  });

  it("takes a key that is held down as one press, but for the arrows", async () => {
    const { user, reported } = setup();
    await user.click(cellAt(0, 1));
    await user.keyboard("{ArrowDown>2/}{Shift>}{2>3/}{/Shift}{3>2/}");
    expect(content(2, 1)).toBe("3");
    await user.keyboard("{Backspace>2/}");
    expect(content(2, 1)).toBe("empty");
    expect(reported.map(({ type }) => type)).toEqual([
      "SELECT_CELL",
      "SELECT_CELL",
      "SELECT_CELL",
      "TOGGLE_CANDIDATE",
      "SET_VALUE",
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
    await user.keyboard("{Control>}1{/Control}{Meta>}2{/Meta}{Alt>}3{/Alt}4 ");
    expect(content(1, 1)).toBe("empty");
    await user.keyboard("{Escape}{Escape}");
    await user.tab();
    window.removeEventListener("keydown", listen);
    expect(seen).toEqual([
      ["1", false],
      ["2", false],
      ["3", false],
      ["4", false],
      [" ", false],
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
    const { user, reported } = setup();
    player().focus();
    await user.keyboard("2");
    expect(button("Highlight 2")).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("3");
    expect(button("Highlight 2")).toHaveAttribute("aria-pressed", "false");
    expect(button("Highlight 3")).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("3");
    expect(button("Highlight 3")).toHaveAttribute("aria-pressed", "false");

    // Escape leaves the cell first, and the next one ends the highlight.
    await user.keyboard("2{ArrowDown}{Escape}");
    expect(isSelected(0, 0)).toBe(false);
    expect(button("Highlight 2")).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Escape}");
    expect(button("Highlight 2")).toHaveAttribute("aria-pressed", "false");
    // No replay shows any of it.
    expect(reported.map(({ type }) => type)).toEqual([
      "SELECT_CELL",
      "DESELECT",
    ]);
  });

  it("tells how to play in the description of the board", () => {
    setup();
    expect(screen.getByRole("grid")).toHaveAccessibleDescription(
      /^Click the board, or go to it with Tab/,
    );
  });
});
