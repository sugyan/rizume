import type { Grid } from "../grid";
import type { ColourSplit } from "../utils/colour-split";
interface InspectedProps {
    grid: Grid;
    split: ColourSplit;
}
/** The band along the whole grid line, under the marks. */
export declare function InspectedBand({ grid, split }: InspectedProps): import("react").JSX.Element;
/**
 * A marker in the middle of each place: a disc where the cell before it is dark,
 * a ring where it is light. They lie over the lines.
 */
export declare function InspectedPlaces({ grid, split }: InspectedProps): import("react").JSX.Element;
export {};
