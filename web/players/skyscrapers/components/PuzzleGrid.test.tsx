// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { BoardCell, Puzzle } from "../state/types";
import { PuzzleGrid } from "./PuzzleGrid";

// Lets React know that the updates below are wrapped in act().
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const n = 4;
const none = Array<null>(n).fill(null);

// The placed 3 rules out the 3 noted next to it, but not the one below that.
const values: Record<string, number> = { "0,0": 3, "2,2": 1 };
const notes: Record<string, number[]> = {
  "0,1": [2, 3],
  "1,1": [2, 3],
  "1,2": [2, 4],
};
const board: BoardCell[][] = Array.from({ length: n }, (_, r) =>
  Array.from({ length: n }, (_, c) => ({
    value: values[`${r},${c}`] ?? null,
    given: false,
    candidates: new Set(notes[`${r},${c}`]),
  })),
);
const puzzle: Puzzle = {
  n,
  board,
  clues: { top: none, bottom: none, left: none, right: none },
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

// Renders the board with 3 highlighted, and returns each cell's classes, row
// by row.
function render(selectedCell: [number, number] | null = null): string[][][] {
  act(() =>
    root.render(
      <PuzzleGrid
        puzzle={puzzle}
        board={board}
        selectedCell={selectedCell}
        highlightValue={3}
        errors={new Set()}
        completed={false}
        hint={null}
        onCellClick={() => {}}
      />,
    ),
  );
  const cells = container.querySelectorAll("div.cell-size.cursor-pointer");
  return board.map((row, r) =>
    row.map((_, c) => Array.from(cells[r * n + c].classList)),
  );
}

describe("PuzzleGrid", () => {
  it("shows where the highlighted digit is and where it can still go", () => {
    const cells = render();
    expect(cells[0][0]).toContain("bg-highlight");
    expect(cells[1][1]).toContain("bg-highlight-bg");
    // Ruled out by the placed 3, no 3 in the notes, and another digit.
    expect(cells[0][1]).toContain("bg-board-bg");
    expect(cells[1][2]).toContain("bg-board-bg");
    expect(cells[2][2]).toContain("bg-board-bg");
  });

  it.each<[string, number, number]>([
    ["a cell with the highlighted digit", 0, 0],
    ["a cell where it can still go", 1, 1],
    ["a plain cell", 2, 2],
  ])("marks a selection with a ring alone, on %s", (_, r, c) => {
    const before = render();
    const after = render([r, c]);

    expect(before[r][c]).not.toContain("inset-ring-selected-ring");
    expect(after[r][c]).toContain("inset-ring-selected-ring");
    // The cell keeps its fill, and no other cell changes.
    expect(after[r][c]).toEqual(expect.arrayContaining(before[r][c]));
    after[r][c] = before[r][c];
    expect(after).toEqual(before);
  });

  it("marks the clue that a full row breaks", () => {
    // From the left, 3 and 4 are visible, and from the right 2 and 4.
    const row = [3, 4, 1, 2];
    const full = board.map((cells, r) =>
      r === 1 ? cells.map((cell, c) => ({ ...cell, value: row[c] })) : cells,
    );
    const clues = {
      ...puzzle.clues,
      left: [null, 3, 1, null],
      right: [null, 2, null, null],
    };
    act(() =>
      root.render(<PuzzleGrid puzzle={{ ...puzzle, clues }} board={full} />),
    );
    const marked = Array.from(container.querySelectorAll(".bg-error-bg"));
    expect(marked.map((clue) => clue.textContent)).toEqual(["3"]);
  });

  it("marks the cells, lines and clues of a hint", () => {
    const clues = { ...puzzle.clues, left: [null, 2, 2, null] };
    const hint = {
      cells: [[2, 1]] as [number, number][],
      lines: [{ row: 2 }, { col: 0 }],
      clues: [{ left: 2 }],
    };
    act(() =>
      root.render(
        <PuzzleGrid puzzle={{ ...puzzle, clues }} board={board} hint={hint} />,
      ),
    );
    const cells = [...container.querySelectorAll("div.cell-size.border")];
    const marked = (fill: string) =>
      cells.flatMap((cell, i) =>
        cell.classList.contains(fill) ? [[Math.floor(i / n), i % n]] : [],
      );
    expect(marked("bg-amber-200")).toEqual(hint.cells);
    expect(marked("bg-hint-line-bg")).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 2],
      [2, 3],
      [3, 0],
    ]);
    const shown = [...container.querySelectorAll("span.rounded-md")];
    expect(
      shown.map((clue) => clue.classList.contains("bg-amber-200")),
    ).toEqual([false, true]);
  });

  it("says what is in a cell to play in, with the clues of its row and column", () => {
    const clues = {
      top: [2, null, null, 1],
      bottom: [null, null, 4, null],
      left: [3, null, 1, null],
      right: none,
    };
    // The third row is full, and shows two buildings from the left.
    const row = [2, 1, 4, 3];
    const cells = board.map((cells, r) =>
      cells.map((cell, c) => ({
        ...cell,
        value: r === 2 ? row[c] : cell.value,
        given: r + c === 0,
      })),
    );
    act(() =>
      root.render(
        <PuzzleGrid
          puzzle={{ ...puzzle, clues }}
          board={cells}
          errors={new Set(["2,3"])}
          onCellClick={() => {}}
        />,
      ),
    );
    const grid = container.querySelector("[role=grid]")!;
    expect(grid.getAttribute("aria-label")).toBe("Board, 4 by 4 cells");
    const names = [...grid.querySelectorAll(":scope > [role=row]")].map((row) =>
      [...row.querySelectorAll(":scope > [role=gridcell]")].map((cell) =>
        cell.getAttribute("aria-label"),
      ),
    );
    expect(names.map((row) => row.length)).toEqual([n, n, n, n]);
    expect([names[0][0], names[0][1], names[1][1], names[2][3]]).toEqual([
      "R1C1, 3, given; clues: top 2, left 3",
      // Its other note is crossed out.
      "R1C2, empty, candidates 2; clues: left 3",
      "R2C2, empty, candidates 2 3",
      "R3C4, 3, incorrect; clues: top 1, left 1 (not met)",
    ]);
    // The clues are not read a second time.
    const shown = [...container.querySelectorAll("span.rounded-md")];
    expect(shown.map((clue) => clue.textContent)).toEqual([
      ..."21",
      ..."31",
      "4",
    ]);
    for (const clue of shown) {
      expect(clue.closest("[aria-hidden=true]")).not.toBeNull();
    }
  });

  it("only shows the board without onCellClick", () => {
    act(() => root.render(<PuzzleGrid puzzle={puzzle} board={board} />));

    const cells = Array.from(
      container.querySelectorAll("div.cell-size.border"),
    );
    expect(cells).toHaveLength(n * n);
    expect(cells.slice(0, 2).map((cell) => cell.textContent)).toEqual([
      "3",
      "23",
    ]);
    // It is no grid to move in: a screen reader reads the numbers.
    expect(
      container.querySelector(
        "[role], [tabindex], [aria-label], [aria-hidden]",
      ),
    ).toBeNull();
    // Nothing is selected, highlighted or wrong, and nothing looks clickable.
    for (const cell of cells) {
      expect(cell.classList).toContain("bg-board-bg");
      expect(cell.classList).not.toContain("inset-ring-selected-ring");
      expect(cell.classList).not.toContain("cursor-pointer");
    }
  });

  it("celebrates a finished board unless told not to", () => {
    const show = (celebrate?: boolean) => {
      act(() =>
        root.render(
          <PuzzleGrid
            puzzle={puzzle}
            board={board}
            completed
            celebrate={celebrate}
          />,
        ),
      );
      return container.querySelectorAll(".cell-rainbow").length;
    };
    expect(show()).toBe(n * n);
    expect(show(false)).toBe(0);
  });
});
