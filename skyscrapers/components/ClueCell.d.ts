import type { ClueValue } from "../state/types";
type Direction = "top" | "bottom" | "left" | "right";
interface ClueCellProps {
    value: ClueValue;
    direction: Direction;
}
export declare function ClueCell({ value, direction }: ClueCellProps): import("react").JSX.Element;
export {};
