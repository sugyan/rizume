import type { Grid } from "../grid";
import { type Highlight } from "../hints/picture";
interface LayerProps {
    grid: Grid;
    highlight: Highlight;
}
/** The tint of the cells, under everything that is drawn on them. */
export declare function LitCells({ grid, highlight }: LayerProps): import("react").JSX.Element | null;
/** Grid lines, sides, a frame and a chain, under the marks. */
export declare function LitPlaces({ grid, highlight }: LayerProps): import("react").JSX.Element | null;
/** The marks of a hint, over those of the player. */
export declare function Ghosts({ grid, highlight }: LayerProps): import("react").JSX.Element | null;
export {};
