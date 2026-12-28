import type { ClueValue } from "../state/types";
type Direction = "top" | "bottom" | "left" | "right";
interface ClueCellProps {
    value: ClueValue;
    direction: Direction;
    /** Whether its row or column is full and shows another number of buildings. */
    broken: boolean;
    /** Whether a hint goes by it. */
    hint: boolean;
}
export declare function ClueCell({ value, direction, broken, hint }: ClueCellProps): import("react").JSX.Element;
export {};
