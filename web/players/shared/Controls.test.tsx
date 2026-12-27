// @vitest-environment happy-dom
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Controls, type HelpButton } from "./Controls";
import { controlsMessages } from "./messages";
import "./test-setup";

function setup(
  overrides: Partial<Parameters<typeof Controls>[0]> = {},
  help: Partial<HelpButton> = {},
) {
  const presses = {
    onUndo: vi.fn<() => void>(),
    onRedo: vi.fn<() => void>(),
    onReset: vi.fn<() => void>(),
    onCheck: vi.fn<() => void>(),
    onHint: vi.fn<() => void>(),
  };
  const { onCheck, onHint, ...changes } = presses;
  render(
    <Controls
      messages={controlsMessages}
      canUndo
      canRedo
      canReset
      check={{ onPress: onCheck, used: 0, ...help }}
      hint={{ onPress: onHint, used: 0, ...help }}
      {...changes}
      {...overrides}
    />,
  );
  return { user: userEvent.setup(), presses: Object.values(presses) };
}

const NAMES = ["Undo", "Redo", "Reset", "Check", "Hint"];

const button = (name: string) => screen.getByRole("button", { name });

/** How often each of the buttons was pressed, in the order of `NAMES`. */
const counts = (presses: { mock: { calls: unknown[] } }[]) =>
  presses.map((press) => press.mock.calls.length);

describe("Controls", () => {
  it("offers its buttons in one order, in a group with a name", async () => {
    const { user, presses } = setup();
    expect(screen.getByRole("group", { name: "Game controls" })).toBeVisible();
    expect(
      screen.getAllByRole("button").map((element) => element.textContent),
    ).toEqual(NAMES);
    for (const name of NAMES) await user.click(button(name));
    expect(counts(presses)).toEqual([1, 1, 1, 1, 1]);
    // From the keyboard as well.
    for (const name of NAMES) {
      button(name).focus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");
    }
    expect(counts(presses)).toEqual([3, 3, 3, 3, 3]);
  });

  it("leaves Check and Hint out where the page doesn't offer them", () => {
    setup({ hint: false });
    expect(button("Check")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Hint" })).toBeNull();
  });

  it("keeps a disabled button in reach of the keys and takes no press of it", async () => {
    const { user, presses } = setup(
      { canUndo: false, canRedo: false, canReset: false },
      { disabled: true },
    );
    for (const name of NAMES) {
      expect(button(name)).toHaveAttribute("aria-disabled", "true");
      await user.click(button(name));
      expect(button(name)).toHaveFocus();
      await user.keyboard("{Enter}");
    }
    expect(counts(presses)).toEqual([0, 0, 0, 0, 0]);
  });

  it("keeps the focus on the button whose last press this was", async () => {
    function OneUndo() {
      const [left, setLeft] = useState(1);
      return (
        <Controls
          messages={controlsMessages}
          canUndo={left > 0}
          onUndo={() => setLeft(left - 1)}
          canRedo={false}
          onRedo={() => {}}
          canReset={false}
          onReset={() => {}}
          check={false}
          hint={false}
        />
      );
    }
    render(<OneUndo />);
    await userEvent.setup().click(button("Undo"));
    expect(button("Undo")).toHaveAttribute("aria-disabled", "true");
    expect(button("Undo")).toHaveFocus();
  });

  it("tells how often Check and Hint were used beside their names", () => {
    setup({ hint: { onPress: () => {}, used: 1 } }, { used: 12 });
    expect(button("Check")).toHaveAccessibleDescription("Used 12 times");
    expect(button("Hint")).toHaveAccessibleDescription("Used 1 time");
    expect(screen.getByText("12")).toHaveAttribute("aria-hidden", "true");
  });

  it("says nothing of a use before there was one", () => {
    setup();
    expect(button("Check")).not.toHaveAttribute("aria-describedby");
    expect(screen.queryByText("0")).toBeNull();
  });

  it("takes a double click on Check and Hint for one press, and a third click for the next", async () => {
    const { user, presses } = setup();
    await user.dblClick(button("Check"));
    await user.tripleClick(button("Hint"));
    // Undo has something to take back for every click.
    await user.dblClick(button("Undo"));
    expect(counts(presses)).toEqual([2, 0, 0, 1, 2]);
  });

  it("presses Check and Hint once with a key that is held down", () => {
    setup();
    for (const name of ["Check", "Hint"]) {
      const pressed = (repeat: boolean) =>
        fireEvent.keyDown(button(name), { key: "Enter", repeat });
      expect(pressed(false)).toBe(true);
      expect(pressed(true)).toBe(false);
    }
  });

  it("takes no press while the answer to the last one is still to come", async () => {
    const { user, presses } = setup({}, { used: 1, busy: true });
    expect(button("Hint")).toHaveAttribute("aria-busy", "true");
    expect(button("Hint")).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Hint"));
    expect(counts(presses)).toEqual([0, 0, 0, 0, 0]);
  });

  // The taps come last: one silences the clicks for a moment.
  const tap = (name: string) => {
    const finger = { pointerId: 1, pointerType: "touch" };
    fireEvent.pointerDown(button(name), finger);
    fireEvent.pointerUp(button(name), finger);
  };

  it("takes a double tap on Check and Hint for one press, and a third tap for the next", () => {
    const { presses } = setup();
    for (const name of ["Check", "Check", "Hint", "Hint", "Hint"]) tap(name);
    tap("Undo");
    tap("Undo");
    expect(counts(presses)).toEqual([2, 0, 0, 1, 2]);
  });

  it("acts on a tap as the finger lifts, and not on the click after it", () => {
    const { presses } = setup();
    for (const name of NAMES) tap(name);
    expect(counts(presses)).toEqual([1, 1, 1, 1, 1]);
    // iOS can give the click of a quick tap to the button that was tapped before.
    fireEvent.click(button("Undo"));
    expect(counts(presses)).toEqual([1, 1, 1, 1, 1]);
  });
});
