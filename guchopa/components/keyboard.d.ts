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
    action: GameAction | {
        type: "hint";
    } | {
        type: "notes";
    };
    /**
     * Whether the key works on the selected cell or moves the selection. After
     * such a key the keyboard focus belongs on the selected cell.
     */
    onBoard: boolean;
}
/** The letters that enter the hands, by `Hand`: the first ones of rock, paper and scissors. */
export declare const HAND_LETTERS: readonly ["R", "P", "S"];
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
export declare function keyCommand(stroke: KeyStroke, hands: readonly Hand[], at: number, noting?: boolean): KeyCommand | null;
