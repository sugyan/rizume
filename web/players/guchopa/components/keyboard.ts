import type { Hand } from "../engine/types";
import type { GameAction } from "../state/types";

/** The parts of a keyboard event that decide what a key does. */
export interface KeyStroke {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** What a key does to a game. */
export interface KeyCommand {
  /**
   * `hint` asks for a hint and `notes` turns the notes of the palette on or
   * off; neither is a change of the game state.
   */
  action: GameAction | { type: "hint" } | { type: "notes" };
  /**
   * Whether the key works on the selected cell or moves the selection. After
   * such a key the keyboard focus belongs on the selected cell.
   */
  onBoard: boolean;
}

/** The letters that enter the hands, by `Hand`: the first ones of rock, paper and scissors. */
export const HAND_LETTERS = ["R", "P", "S"] as const;

function onBoard(action: GameAction): KeyCommand {
  return { action, onBoard: true };
}

/** The hand that a key enters: by its number in `hands`, or by its letter. */
function handOf(key: string, hands: readonly Hand[]): Hand | undefined {
  return hands.find(
    (hand, index) =>
      key === `${index + 1}` || key === HAND_LETTERS[hand].toLowerCase(),
  );
}

/**
 * The keyboard of the player. `hands` are the hands in play, in the order in
 * which the player shows them.
 *
 * - the arrow keys move the selection;
 * - `1` places the first hand, `2` the second one and `3` the third one, and
 *   `R` places rock, `P` paper and `S` scissors. With three hands these keys
 *   do what the buttons of the palette do: a hand that the cell holds already
 *   is taken out again, and with `noting` they write the note of the cell;
 * - `N` turns the notes on or off, with three hands only;
 * - `0`, Backspace and Delete empty the cell, or clear the note of an empty
 *   one;
 * - Space and Enter cycle the cell: empty, every hand in its order, and empty
 *   again;
 * - Ctrl+Z or Cmd+Z undoes; with Shift, and as Ctrl+Y, it redoes;
 * - `H` asks for a hint;
 * - Escape removes the selection.
 *
 * Returns `null` for every other key, which the player then leaves alone.
 * `at` is the time of the key press in milliseconds, for cycling.
 */
export function keyCommand(
  stroke: KeyStroke,
  hands: readonly Hand[],
  at: number,
  noting = false,
): KeyCommand | null {
  if (stroke.altKey) return null;
  const threeHands = hands.length === 3;
  const key = stroke.key.length === 1 ? stroke.key.toLowerCase() : stroke.key;

  if (stroke.ctrlKey || stroke.metaKey) {
    if (key === "z") {
      return {
        action: { type: stroke.shiftKey ? "redo" : "undo" },
        onBoard: false,
      };
    }
    if (key === "y" && !stroke.metaKey && !stroke.shiftKey) {
      return { action: { type: "redo" }, onBoard: false };
    }
    return null;
  }

  switch (key) {
    case "ArrowUp":
      return onBoard({ type: "move", direction: "up" });
    case "ArrowDown":
      return onBoard({ type: "move", direction: "down" });
    case "ArrowLeft":
      return onBoard({ type: "move", direction: "left" });
    case "ArrowRight":
      return onBoard({ type: "move", direction: "right" });
    case " ":
    case "Enter":
      return onBoard({ type: "cycle", at, hands });
    case "0":
    case "Backspace":
    case "Delete":
      return onBoard({ type: "clear" });
    case "h":
      return { action: { type: "hint" }, onBoard: false };
    case "n":
      return threeHands ? { action: { type: "notes" }, onBoard: false } : null;
    case "Escape":
      return { action: { type: "select", cell: null }, onBoard: false };
  }

  const hand = handOf(key, hands);
  if (hand === undefined) return null;
  if (!threeHands) return onBoard({ type: "place", hand });
  return onBoard({ type: noting ? "toggleNote" : "toggleHand", hand });
}
