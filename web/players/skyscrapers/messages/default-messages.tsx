import type { ReactNode } from "react";
import type {
  CluePosition,
  HintAction,
  HintReason,
  Line,
  Technique,
} from "../engine/types";
import {
  controlsMessages,
  dialogMessages,
  difficultyNames,
  formMessages,
  frameMessages,
} from "../../shared/messages";
import type { EntryRefusal } from "../state/refusal";

/** A cell, by its row and column, counted from 1. */
function cell(row: number, col: number): string {
  return `R${row + 1}C${col + 1}`;
}

function cells(cells: readonly [number, number][], between = ", "): string {
  return cells.map(([row, col]) => cell(row, col)).join(between);
}

function line(line: Line): string {
  return "row" in line ? `row ${line.row + 1}` : `column ${line.col + 1}`;
}

function lines(lines: readonly Line[]): string {
  return lines.map(line).join(", ");
}

function clue(clue: CluePosition): string {
  if ("top" in clue) return `top clue of column ${clue.top + 1}`;
  if ("bottom" in clue) return `bottom clue of column ${clue.bottom + 1}`;
  if ("left" in clue) return `left clue of row ${clue.left + 1}`;
  return `right clue of row ${clue.right + 1}`;
}

/** On which side of its line a clue is. */
function side(clue: CluePosition): string {
  return Object.keys(clue)[0];
}

/** What a step does to the board. */
function actions(actions: readonly HintAction[]): string {
  return actions
    .map(({ kind, row, col, value }) =>
      kind === "place"
        ? `Place ${value} at ${cell(row, col)}`
        : `Eliminate ${value} from ${cell(row, col)}`,
    )
    .join(", ");
}

/** What a screen reader hears of a cell. */
export interface CellDescription {
  row: number;
  col: number;
  value: number | null;
  /** What an empty cell shows as what it can still take, without what is crossed out. */
  candidates: readonly number[];
  given: boolean;
  wrong: boolean;
  /** Those of its row and column, with whether a full line breaks them. */
  clues: readonly {
    side: "top" | "bottom" | "left" | "right";
    value: number;
    broken: boolean;
  }[];
}

/** A text for each kind of reason, which gets a reason of that kind. */
type ReasonMessages = {
  [K in HintReason["kind"]]: (
    reason: Extract<HintReason, { kind: K }>,
  ) => string;
};

/**
 * Every text the player shows, in English, the only language in this package.
 * A host shows another language, or other words, by passing its own texts in
 * the same shape as `messages`.
 *
 * A text with values in it is a function that builds the whole sentence, since
 * another language may put them in another order.
 */
export const defaultMessages = {
  title: "Skyscrapers",
  difficulties: difficultyNames,
  ...frameMessages,
  ...dialogMessages,
  resetMessage: "All entries and notes will be cleared. This cannot be undone.",
  leaveMessage: "The entries and notes on this board will be lost.",

  /** The board, for a screen reader. */
  board: {
    label: (n: number) => `Board, ${n} by ${n} cells`,
    /** A cell: what is in it, and the clues of its row and column. */
    cell: ({
      row,
      col,
      value,
      candidates,
      given,
      wrong,
      clues,
    }: CellDescription) => {
      const parts = [cell(row, col), value ?? "empty"];
      if (candidates.length > 0)
        parts.push(`candidates ${candidates.join(" ")}`);
      if (given) parts.push("given");
      if (wrong) parts.push("incorrect");
      const around = clues.map(
        ({ side, value, broken }) =>
          `${side} ${value}${broken ? " (not met)" : ""}`,
      );
      return around.length === 0
        ? parts.join(", ")
        : `${parts.join(", ")}; clues: ${around.join(", ")}`;
    },
  },

  /** The buttons under the board. */
  palette: {
    /** What a screen reader calls each row of them. */
    highlights: "Highlight",
    numbers: "Numbers",
    notes: "Notes",
    highlight: (value: number) => `Highlight ${value}`,
    /** How many of the number are still to be placed, which its button shows as bars. */
    left: (count: number) =>
      count === 0 ? "All on the board" : `${count} left`,
    note: (value: number) => `Note ${value}`,
    erase: "Erase",
    /** The switch. Its button has room for one short word of it. */
    autoCandidates: "Auto candidates",
    auto: "Auto",
    /** Why a press does nothing. `value` is `null` for the button that erases. */
    refused: ({
      reason,
      value,
    }: {
      reason: EntryRefusal;
      value: number | null;
    }): string => {
      switch (reason) {
        case "solved":
          return "The puzzle is solved.";
        case "nothing-selected":
          return "Select a cell first.";
        case "given":
          return "This number is given and cannot be changed.";
        case "filled":
          return "Only an empty cell can have notes.";
        case "nothing-to-erase":
          return "There is nothing to erase in this cell.";
        case "ruled-out":
          return `The row or the column has a ${value} already.`;
        case "last-candidate":
          return `${value} is the only candidate left here.`;
      }
    },
  },

  /** The controls that every player has. */
  controls: controlsMessages,

  hint: {
    techniques: {
      "naked-singles": "Naked Single",
      "hidden-singles": "Hidden Single",
      "clue-pruning": "Clue Pruning",
      "visibility-analysis": "Visibility Analysis",
      "naked-sets": "Naked Set",
      "x-wing": "X-Wing",
      "xy-chain": "XY-Chain",
      "als-xz": "ALS-XZ",
      "prefix-permutation": "Prefix Permutation",
      "simple-permutation": "Simple Permutation",
      "permutation-enumeration": "Permutation Enumeration",
      "dual-clue-permutation": "Dual-Clue Permutation",
      "simple-forcing-chain": "Simple Forcing Chain",
      "full-forcing-chain": "Full Forcing Chain",
    } satisfies Record<Technique, string>,
    descriptions: {
      "naked-singles": "A cell has only one possible value left.",
      "hidden-singles": "A value fits in only one cell of a row or column.",
      "clue-pruning":
        "An edge clue rules out values that can't be placed without breaking visibility.",
      "visibility-analysis":
        "Combining a clue with placed buildings forces or forbids specific values.",
      "naked-sets":
        "A group of cells in a line shares exactly that many candidates, locking those values to those cells.",
      "x-wing":
        "A value's candidates form a rectangle across two rows/columns, so other cells in those columns/rows can't hold it.",
      "xy-chain":
        "A chain of cells with exactly two candidates each forces a value into one endpoint, so cells sharing a row or column with both ends can drop it.",
      "als-xz":
        "Two cell groups, each one short of being locked to a fixed set of values, share a common value, letting another shared value be eliminated from cells that share a row or column with both groups.",
      "prefix-permutation":
        "Reading out from an edge clue, the cells up to this one already fix how many buildings are visible so far. If every way of filling them makes the clue's count unreachable, the value is ruled out.",
      "simple-permutation":
        "Only one row/column permutation matches the clue, fixing some cells.",
      "permutation-enumeration":
        "Enumerating row/column permutations consistent with a clue rules out candidates that appear in none of them.",
      "dual-clue-permutation":
        "Combining two opposing clues on the same line rules out permutations and their candidates.",
      "simple-forcing-chain":
        "Assuming a value in a cell quickly leads to a contradiction, so it can be removed.",
      "full-forcing-chain":
        "Following a chain of forced consequences from a guess leads to a contradiction.",
    } satisfies Record<Technique, string>,
    cell,
    actions,
    /**
     * Where to look, which stands under the description until the player asks
     * for more. It names no value that the step is about to place or eliminate,
     * but for a fish, which can't be found without one.
     */
    places: {
      "single-candidate": ({ row, col }) => `Look at ${cell(row, col)}.`,
      "unique-in-line": (reason) => `Look at ${line(reason.line)}.`,
      "set-in-line": (reason) => `Look at ${line(reason.line)}.`,
      "fish-pattern": (reason) =>
        `Look where ${reason.value} can go in ${lines(reason.base_lines)}.`,
      "permutation-elimination": (reason) =>
        `Look at ${line(reason.line)} from its ${side(reason.clue)} clue.`,
      "dual-clue-permutation-elimination": (reason) =>
        `Look at ${line(reason.line)} from both of its clues.`,
      "xy-chain-elimination": (reason) =>
        `Follow the candidates along ${cells(reason.chain, " → ")}.`,
      "als-xz-elimination": (reason) =>
        `Look at the groups {${cells(reason.als_a)}} and {${cells(reason.als_b)}}.`,
      "forcing-chain-elimination": (reason) =>
        `Look at ${cell(...reason.assumed_cell)}.`,
      "initial-clue-constraint": (reason) =>
        `Look at the ${clue(reason.clue)}.`,
      "visibility-forcing": (reason) =>
        `Look at ${line(reason.line)} from its ${side(reason.clue)} clue.`,
    } satisfies ReasonMessages,
    /** Why the solver took a step, in plain language. */
    reasons: {
      "single-candidate": ({ row, col }) =>
        `${cell(row, col)} has only one remaining candidate.`,
      "unique-in-line": (reason) =>
        `${reason.value} can only go in one cell of ${line(reason.line)}.`,
      "set-in-line": (reason) =>
        `In ${line(reason.line)}, the values {${reason.values.join(", ")}} are confined to ${cells(reason.cells)}.`,
      "fish-pattern": (reason) =>
        `Fish pattern on value ${reason.value}: candidates in ${lines(reason.base_lines)} are covered by ${lines(reason.cover_lines)}.`,
      "permutation-elimination": (reason) =>
        `Permutation reasoning on ${line(reason.line)} (${clue(reason.clue)}) rules out the eliminated candidates.`,
      "dual-clue-permutation-elimination": (reason) =>
        `Combining ${clue(reason.clue_a)} and ${clue(reason.clue_b)} on ${line(reason.line)} rules out the eliminated candidates.`,
      "xy-chain-elimination": (reason) =>
        `XY-Chain ${cells(reason.chain, " → ")} forces ${reason.eliminated_value} into one of its endpoints, eliminating it from cells seeing both ends.`,
      "als-xz-elimination": (reason) =>
        `ALS-XZ: groups {${cells(reason.als_a)}} and {${cells(reason.als_b)}} link through ${reason.rcc_value}, forcing ${reason.eliminated_value} into one of them — so ${reason.eliminated_value} is removed from cells seeing both.`,
      "forcing-chain-elimination": (reason) =>
        `Assuming ${reason.assumed_value} at ${cell(...reason.assumed_cell)} leads to a contradiction, so it can be eliminated.`,
      "initial-clue-constraint": (reason) =>
        `The ${clue(reason.clue)} forces this elimination from the start.`,
      "visibility-forcing": (reason) =>
        `Visibility analysis on ${line(reason.line)} (${clue(reason.clue)}) forces this constraint.`,
    } satisfies ReasonMessages,
    /** Above the candidates that the solver sees in each cell of the step. */
    candidates: "Expected candidates",
    confirmed: (value: number) => `confirmed = ${value}`,

    // Why there is no hint. The first one follows what Check says.
    fixFirst: (mistakes: number) =>
      `Correct ${mistakes === 1 ? "it" : "them"} to get a hint.`,
    none: "No hint available.",
    failed: (message: string) => `Hint failed: ${message}`,
  },

  form: formMessages,

  /** How to play. The example's texts are about the grid that it shows. */
  rules: {
    goal: "Goal",
    goalText: (
      <>
        Fill the grid so that each row and column contains every number from 1
        to <em>n</em> exactly once (where <em>n</em> is the grid size).
      </>
    ) as ReactNode,
    clues: "Clues",
    cluesText: (
      <>
        Each number in the grid represents a building of that height. The clue
        numbers around the edges tell you how many buildings are{" "}
        <strong>visible</strong> when looking along that row or column from that
        direction. A taller building hides all shorter buildings behind it.
      </>
    ) as ReactNode,
    example: "Example",
    exampleText: (
      <>
        Look at the highlighted row{" "}
        <strong className="font-mono">[2, 1, 4, 3]</strong> from the left (clue
        = <strong>2</strong>):
      </>
    ) as ReactNode,
    /** What becomes of each building of the row, in order. */
    exampleBuildings: [
      <>
        <strong>2</strong> — visible (first building)
      </>,
      <>
        <strong>1</strong> — hidden behind 2
      </>,
      <>
        <strong>4</strong> — visible (taller than 2)
      </>,
      <>
        <strong>3</strong> — hidden behind 4
      </>,
    ] as ReactNode[],
    exampleResult: "2 buildings are visible, matching the clue.",
    play: "Playing",
    /** One paragraph for each. */
    playTexts: [
      "Tap or click a cell to select it, then press a number under the board to put it there. Press the same number again to take it back.",
      "The small numbers below write down which numbers an empty cell can still take.",
      "Turn Auto on to see in every empty cell the numbers that are not in its row or column yet. What follows from the clues is for you to find: with the small numbers, you can strike out more.",
      "When one number is left in a cell, double-tap or double-click the cell to put it there.",
      "The buttons above the numbers highlight a number on the board, and so does a tap on it there. The bars on a button show how many of its number are still missing.",
    ] as ReactNode[],
    keyboard: "Keyboard",
    keyboardText:
      "Click the board, or go to it with Tab, and move between the cells with the arrow keys. The number keys enter a number, and with Shift they write a note. Backspace clears the cell. While no cell is selected, as after Esc, the number keys highlight a number on the board. Ctrl+Z takes a step back.",
  },
};

/** Every text the player shows, by the place that shows it. */
export type Messages = typeof defaultMessages;
