interface HighlightPillProps {
    active: boolean;
    value: number | null;
    open: boolean;
    onToggle: () => void;
}
interface HighlightPanelProps {
    n: number;
    value: number | null;
    onSelect: (value: number) => void;
    onClear: () => void;
}
/**
 * The button that opens the highlight picker. Shows "Highlight" when nothing is
 * highlighted and the active number, filled as on the board, otherwise.
 *
 * Highlighting is decoupled from cell selection and value entry: the number
 * pad's answer row is value-entry only, so highlighting a digit board-wide —
 * including digits not yet placed anywhere — goes through this picker (or the
 * keyboard digit shortcut when no cell is selected). Open state and dismissal
 * live in SkyscrapersTools so the panel can expand full-width in the controls
 * flow (see HighlightPanel) rather than overlaying the controls below.
 */
export declare function HighlightPill({ active, value, open, onToggle, }: HighlightPillProps): import("react").JSX.Element;
/**
 * The 1..n chips (plus clear) for picking the highlighted number. Rendered
 * in-flow by SkyscrapersTools, under Fill memo and Highlight, so it pushes the
 * controls below down instead of overlapping them. Re-selecting the active
 * number clears it.
 */
export declare function HighlightPanel({ n, value, onSelect, onClear, }: HighlightPanelProps): import("react").JSX.Element;
export {};
