import type { Cell } from "../engine/types";

/** The cell that an element of the board belongs to, or `null` for any other element. */
export function cellOfElement(element: Element | null): Cell | null {
  const cell = element?.closest<HTMLElement>(".guchopa-cell");
  if (cell == null) return null;
  return { row: Number(cell.dataset.row), col: Number(cell.dataset.col) };
}

/** The element of a cell of the board that lies in a container. */
export function elementOfCell(
  container: Element,
  { row, col }: Cell,
): HTMLElement | null {
  return container.querySelector(
    `.guchopa-cell[data-row="${row}"][data-col="${col}"]`,
  );
}
