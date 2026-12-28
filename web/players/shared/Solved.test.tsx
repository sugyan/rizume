// @vitest-environment happy-dom
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { controlsMessages } from "./messages";
import { NextPuzzleButton, Solved } from "./Solved";
import "./test-setup";

it("says that the board is solved, with a check mark as after a check", () => {
  const { container } = render(<Solved messages={controlsMessages} />);
  expect(container.textContent).toBe("Solved!");
  const strong = container.querySelector("strong");
  expect(strong?.textContent).toBe("Solved!");
  expect(strong?.querySelectorAll("svg[aria-hidden=true]")).toHaveLength(1);
});

it("asks for the next puzzle once for a click, a double click and a key", async () => {
  const onPress = vi.fn<() => void>();
  render(
    <NextPuzzleButton label="Next puzzle" onPress={onPress} busy={false} />,
  );
  const button = screen.getByRole("button", { name: "Next puzzle" });
  expect(button.hasAttribute("aria-busy")).toBe(false);
  const user = userEvent.setup();
  await user.click(button);
  expect(onPress).toHaveBeenCalledTimes(1);
  await user.dblClick(button);
  expect(onPress).toHaveBeenCalledTimes(2);
  await user.keyboard("{Enter}");
  expect(onPress).toHaveBeenCalledTimes(3);
  // A key that is held down goes on as Enter again and again.
  expect(fireEvent.keyDown(button, { key: "Enter", repeat: true })).toBe(false);
});

it("takes no press while it is busy, and keeps the focus", async () => {
  const onPress = vi.fn<() => void>();
  const view = render(
    <NextPuzzleButton label="Next puzzle" onPress={onPress} busy={false} />,
  );
  const button = screen.getByRole("button");
  button.focus();
  view.rerender(
    <NextPuzzleButton label="Generating…" onPress={onPress} busy />,
  );
  expect(screen.getByRole("button", { name: "Generating…" })).toBe(button);
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(button.getAttribute("aria-disabled")).toBe("true");
  expect(document.activeElement).toBe(button);
  await userEvent.click(button);
  expect(onPress).not.toHaveBeenCalled();
});
