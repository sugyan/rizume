import { expect, it } from "vitest";
import { digitOf } from "./keys";

it("finds the digit on a key, whatever Shift or the layout makes of it", () => {
  expect(digitOf({ key: "1", code: "Digit1" })).toBe("1");
  expect(digitOf({ key: "!", code: "Digit1" })).toBe("1");
  expect(digitOf({ key: "&", code: "Digit1" })).toBe("1");
  expect(digitOf({ key: "à", code: "Digit0" })).toBe("0");
  expect(digitOf({ key: "3", code: "Numpad3" })).toBe("3");
});

it("finds none on any other key", () => {
  for (const [key, code] of [
    ["r", "KeyR"],
    ["ArrowDown", "Numpad2"],
    ["F1", "F1"],
    ["!", ""],
  ] as const) {
    expect(digitOf({ key, code })).toBeUndefined();
  }
});
