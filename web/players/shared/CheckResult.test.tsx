// @vitest-environment happy-dom
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { CheckResult } from "./CheckResult";
import { controlsMessages } from "./messages";
import "./test-setup";

/** What the line says, with the page's marks around the sentences that are strong. */
function line(mistakes: number, more?: string) {
  const { container } = render(
    <CheckResult messages={controlsMessages} mistakes={mistakes} more={more} />,
  );
  const strong = container.querySelector("strong")!;
  expect(container.querySelectorAll("strong")).toHaveLength(1);
  return {
    text: container.textContent,
    strong: strong.textContent,
    marks: container.querySelectorAll("svg[aria-hidden=true]").length,
  };
}

it("says that nothing is wrong, with a check mark", () => {
  const text = "No mistakes so far.";
  expect(line(0)).toEqual({ text, strong: text, marks: 1 });
  // There is nothing to say more about.
  expect(line(0, "Correct it.")).toEqual({ text, strong: text, marks: 1 });
});

it("says how many entries are wrong, and what the player adds to that", () => {
  const one = "There is 1 mistake.";
  expect(line(1)).toEqual({ text: one, strong: one, marks: 0 });
  const two = "There are 2 mistakes.";
  expect(line(2, "Correct them.")).toEqual({
    text: `${two} Correct them.`,
    strong: two,
    marks: 0,
  });
});
