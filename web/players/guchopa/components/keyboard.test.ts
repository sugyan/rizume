import { describe, expect, it } from "vitest";
import type { Hand } from "../engine/types";
import { keyCommand, type KeyStroke } from "./keyboard";

const TWO: readonly Hand[] = [0, 1];
const THREE: readonly Hand[] = [0, 1, 2];

function stroke(key: string, modifiers: Partial<KeyStroke> = {}): KeyStroke {
  return {
    key,
    code: "",
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...modifiers,
  };
}

function action(key: string, modifiers: Partial<KeyStroke> = {}, hands = TWO) {
  return keyCommand(stroke(key, modifiers), hands, 123)?.action ?? null;
}

/** What a key does with Shift in the game with three hands. */
function noted(key: string, code = "") {
  return action(key, { code, shiftKey: true }, THREE);
}

describe("keyCommand", () => {
  it("moves the selection with the arrow keys", () => {
    expect(action("ArrowUp")).toEqual({ type: "move", direction: "up" });
    expect(action("ArrowDown")).toEqual({ type: "move", direction: "down" });
    expect(action("ArrowLeft")).toEqual({ type: "move", direction: "left" });
    expect(action("ArrowRight")).toEqual({ type: "move", direction: "right" });
  });

  it("places hands with digits and letters, in either case", () => {
    for (const key of ["1", "r", "R"])
      expect(action(key)).toEqual({ type: "place", hand: 0 });
    for (const key of ["2", "p", "P"])
      expect(action(key)).toEqual({ type: "place", hand: 1 });
  });

  it("knows scissors only when three hands are in play", () => {
    for (const key of ["3", "s", "S"]) {
      expect(action(key)).toBeNull();
      expect(action(key, {}, THREE)).toEqual({ type: "toggleHand", hand: 2 });
    }
  });

  it("does with three hands what the buttons of the palette do", () => {
    for (const [hand, keys] of [
      [0, ["1", "r", "R"]],
      [1, ["2", "p", "P"]],
      [2, ["3", "s", "S"]],
    ] as const) {
      for (const key of keys) {
        expect(action(key, {}, THREE)).toEqual({ type: "toggleHand", hand });
        expect(noted(key)).toEqual({ type: "toggleNote", hand });
      }
    }
    // With Shift or without, these keys fill and empty the cell.
    expect(noted(" ")).toEqual({ type: "cycle", at: 123, hands: THREE });
    expect(noted("0")).toEqual({ type: "clear" });
  });

  it("finds the digits by their keys, whatever Shift or the layout makes of them", () => {
    expect(noted("@", "Digit2")).toEqual({ type: "toggleNote", hand: 1 });
    expect(noted('"', "Digit2")).toEqual({ type: "toggleNote", hand: 1 });
    expect(noted(")", "Digit0")).toEqual({ type: "clear" });
    expect(action("é", { code: "Digit2" }, THREE)).toEqual({
      type: "toggleHand",
      hand: 1,
    });
    expect(action("é", { code: "Digit2" })).toEqual({ type: "place", hand: 1 });
  });

  it("writes no notes with two hands", () => {
    expect(action("P", { shiftKey: true })).toEqual({ type: "place", hand: 1 });
  });

  it("numbers the hands in their order and leaves them their letters", () => {
    const order: readonly Hand[] = [0, 2, 1];
    for (const [hand, keys] of [
      [0, ["1", "r"]],
      [2, ["2", "s"]],
      [1, ["3", "p"]],
    ] as const) {
      for (const key of keys) {
        expect(action(key, {}, order)).toEqual({ type: "toggleHand", hand });
      }
    }
    expect(action(" ", {}, order)).toEqual({
      type: "cycle",
      at: 123,
      hands: order,
    });
  });

  it("empties the cell", () => {
    for (const key of ["0", "Backspace", "Delete"])
      expect(action(key)).toEqual({ type: "clear" });
  });

  it("cycles the cell with the time of the key press", () => {
    const cycle = { type: "cycle", at: 123, hands: TWO };
    expect(action(" ")).toEqual(cycle);
    expect(action("Enter")).toEqual(cycle);
  });

  it("undoes and redoes", () => {
    expect(action("z", { ctrlKey: true })).toEqual({ type: "undo" });
    expect(action("z", { metaKey: true })).toEqual({ type: "undo" });
    expect(action("Z", { ctrlKey: true, shiftKey: true })).toEqual({
      type: "redo",
    });
    expect(action("Z", { metaKey: true, shiftKey: true })).toEqual({
      type: "redo",
    });
    expect(action("y", { ctrlKey: true })).toEqual({ type: "redo" });
    expect(action("y", { metaKey: true })).toBeNull();
  });

  it("removes the selection with Escape", () => {
    expect(action("Escape")).toEqual({ type: "select", cell: null });
  });

  it("asks for a hint with H, in either case and with either rule set", () => {
    expect(action("h")).toEqual({ type: "hint" });
    expect(action("H", { shiftKey: true })).toEqual({ type: "hint" });
    expect(action("h", {}, THREE)).toEqual({ type: "hint" });
    // Ctrl+H and Cmd+H belong to the browser and the system.
    expect(action("h", { ctrlKey: true })).toBeNull();
    expect(action("h", { metaKey: true })).toBeNull();
  });

  it("says which keys belong to the board", () => {
    const onBoard = (key: string, modifiers: Partial<KeyStroke> = {}) =>
      keyCommand(stroke(key, modifiers), TWO, 0)?.onBoard;
    for (const key of ["ArrowUp", "1", "p", "0", "Backspace", " ", "Enter"]) {
      expect(onBoard(key)).toBe(true);
    }
    expect(onBoard("Escape")).toBe(false);
    expect(onBoard("h")).toBe(false);
    expect(onBoard("z", { ctrlKey: true })).toBe(false);
  });

  it("leaves every other key alone", () => {
    for (const key of ["a", "n", "4", "9", "Tab", "Home", "F5", "Shift", "!"]) {
      expect(action(key)).toBeNull();
      expect(action(key, {}, THREE)).toBeNull();
    }
    expect(action("r", { ctrlKey: true })).toBeNull();
    expect(action("p", { metaKey: true })).toBeNull();
    expect(action("1", { altKey: true })).toBeNull();
    expect(action("ArrowLeft", { altKey: true })).toBeNull();
    expect(action("z", { ctrlKey: true, altKey: true })).toBeNull();
  });
});
