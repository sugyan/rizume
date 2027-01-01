import { describe, expect, it } from "vitest";
import type { BoardCell } from "../state/types";
import { markRefusal, marksLeft, shownBoard, toggledMarks } from "./candidates";

type Marks = number[] | null;

/**
 * A board from its rows: a number is an entry, a list the marks of an empty cell, and
 * `null` an empty cell without marks.
 */
function boardOf(rows: (number | Marks)[][]): BoardCell[][] {
  return rows.map((row) =>
    row.map((cell) => ({
      value: typeof cell === "number" ? cell : null,
      given: false,
      candidates: new Set(Array.isArray(cell) ? cell : []),
    })),
  );
}

const sorted = (marks: Iterable<number>) => [...marks].sort((a, b) => a - b);

/** What each cell of the first row shows: an entry, or a list. */
function firstRow(board: BoardCell[][]) {
  return board[0].map(({ value, candidates }) => value ?? sorted(candidates));
}

// 3 stands in the row of the first cell, and 4 in its column.
const board = boardOf([
  [null, [1, 2, 3], 3, [2]],
  [null, null, null, null],
  [4, null, null, null],
  [null, null, null, null],
]);
const auto = { board, autoCandidates: true };
const marksOnly = { board, autoCandidates: false };

describe("shownBoard", () => {
  it("is the board itself without automatic candidates", () => {
    expect(shownBoard(marksOnly)).toBe(board);
  });

  it("shows what the row and the column leave of the marks, or of every number", () => {
    expect(firstRow(shownBoard(auto))).toEqual([[1, 2], [1, 2], 3, [2]]);
  });

  it("leaves the marks as they are", () => {
    const before = firstRow(board);
    shownBoard(auto);
    expect(firstRow(board)).toEqual(before);
  });

  it("shows nothing where the marks are all ruled out", () => {
    const wrong = boardOf([
      [[3], null, 3, null],
      ...Array.from({ length: 3 }, () => [null, null, null, null]),
    ]);
    expect(
      firstRow(shownBoard({ board: wrong, autoCandidates: true }))[0],
    ).toEqual([]);
  });
});

describe("a toggle without automatic candidates", () => {
  it("puts a mark in or takes it out, whatever stands in the row", () => {
    expect(sorted(toggledMarks(marksOnly, 0, 1, 1))).toEqual([2, 3]);
    expect(sorted(toggledMarks(marksOnly, 0, 1, 4))).toEqual([1, 2, 3, 4]);
    expect(sorted(toggledMarks(marksOnly, 0, 0, 3))).toEqual([3]);
    expect(sorted(toggledMarks(marksOnly, 0, 3, 2))).toEqual([]);
  });

  it("is never refused", () => {
    for (const value of [1, 2, 3, 4])
      expect(markRefusal(marksOnly, 0, 0, value)).toBeNull();
  });
});

describe("a toggle with automatic candidates", () => {
  it("strikes a number out of all that a cell without marks can hold", () => {
    expect(sorted(toggledMarks(auto, 0, 0, 1))).toEqual([2, 3, 4]);
  });

  it("keeps no marks where nothing is struck out any more", () => {
    const struck = boardOf([
      [[2, 3, 4], null, 3, null],
      ...Array.from({ length: 3 }, () => [null, null, null, null]),
    ]);
    const state = { board: struck, autoCandidates: true };
    expect(sorted(toggledMarks(state, 0, 0, 1))).toEqual([]);
  });

  it("refuses a number that the row or the column has", () => {
    expect(markRefusal(auto, 0, 0, 3)).toBe("ruled-out");
    expect(markRefusal(auto, 0, 0, 4)).toBe("ruled-out");
    expect(toggledMarks(auto, 0, 0, 3)).toBe(board[0][0].candidates);
  });

  it("refuses to take the last candidate", () => {
    expect(markRefusal(auto, 0, 3, 2)).toBe("last-candidate");
    expect(toggledMarks(auto, 0, 3, 2)).toBe(board[0][3].candidates);
    expect(markRefusal(auto, 0, 3, 1)).toBeNull();
  });
});

describe("what a hint leaves of the marks", () => {
  it("is what it says without automatic candidates", () => {
    expect(sorted(marksLeft(marksOnly, 0, 0, [1]))).toEqual([1]);
  });

  it("keeps the numbers that are only ruled out for now", () => {
    expect(sorted(marksLeft(auto, 0, 0, [1]))).toEqual([1, 3, 4]);
    // The player had struck 4 out before.
    expect(sorted(marksLeft(auto, 0, 1, [1]))).toEqual([1, 3]);
  });

  it("is nothing where the hint strikes nothing out", () => {
    expect(sorted(marksLeft(auto, 0, 0, [1, 2]))).toEqual([]);
  });
});
