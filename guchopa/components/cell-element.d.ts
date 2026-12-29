import type { Cell } from "../engine/types";
/** The cell that an element of the board belongs to, or `null` for any other element. */
export declare function cellOfElement(element: Element | null): Cell | null;
/** The element of a cell of the board that lies in a container. */
export declare function elementOfCell(container: Element, { row, col }: Cell): HTMLElement | null;
