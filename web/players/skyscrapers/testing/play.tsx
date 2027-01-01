/* A small puzzle on the page, and what a test sees and presses there. */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Player, type PlayerProps } from "../components/Player";
import type { SkyscrapersEngine } from "../engine/types";
import type { GameAction, Puzzle } from "../state/types";

const SOLUTION = [
  [1, 2, 3],
  [2, 3, 1],
  [3, 1, 2],
];

/** A puzzle whose top left cell is given. */
const puzzle: Puzzle = {
  n: 3,
  board: SOLUTION.map((row, r) =>
    row.map((value, c) => ({
      value: r + c === 0 ? value : null,
      given: r + c === 0,
      candidates: new Set<number>(),
    })),
  ),
  clues: {
    top: [3, null, 1],
    bottom: [null, 2, null],
    left: [3, null, null],
    right: [null, 2, null],
  },
};

const engine: SkyscrapersEngine = {
  generatePuzzle: () => Promise.reject(new Error("not used")),
  requestHint: () => Promise.resolve(null),
  randomSeed: () => 0n,
};

export function setup(props: Partial<PlayerProps> = {}) {
  const reported: GameAction[] = [];
  const view = render(
    <>
      <Player
        puzzle={puzzle}
        solution={SOLUTION}
        engine={engine}
        onAction={(action) => reported.push(action)}
        {...props}
      />
      <button>outside</button>
    </>,
  );
  return { user: userEvent.setup(), reported, ...view };
}

export const player = () => screen.getByRole("group", { name: "Skyscrapers" });
export const button = (name: string) => screen.getByRole("button", { name });
export const auto = () =>
  screen.getByRole("switch", { name: "Auto candidates" });
export const status = () => screen.getByRole("status");

export function cellAt(row: number, col: number): HTMLElement {
  const name = new RegExp(`^R${row + 1}C${col + 1},`);
  return screen.getByRole("gridcell", { name });
}

/** What is in a cell, as its name says it. */
export function content(row: number, col: number): string {
  const name = cellAt(row, col).getAttribute("aria-label")!;
  return name.split(";")[0].split(", ").slice(1).join(", ");
}

export function isSelected(row: number, col: number): boolean {
  return cellAt(row, col).classList.contains("inset-ring-selected-ring");
}
