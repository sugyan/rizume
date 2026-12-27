// @vitest-environment happy-dom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PressButton } from "./PressButton";
import "./test-setup";

it("has the focus when it is pressed, and hands nothing on", () => {
  const focused: (Element | null)[] = [];
  const onPress = vi.fn(() => focused.push(document.activeElement));
  render(<PressButton onPress={onPress}>Rules</PressButton>);
  const button = screen.getByRole("button", { name: "Rules" });

  fireEvent.click(button);
  button.blur();
  const finger = { pointerId: 1, pointerType: "touch" };
  fireEvent.pointerDown(button, finger);
  expect(document.activeElement).not.toBe(button);
  fireEvent.pointerUp(button, finger);

  expect(focused).toEqual([button, button]);
  expect(onPress.mock.calls).toEqual([[], []]);
});
