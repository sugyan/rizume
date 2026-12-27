interface SkyscrapersToolsProps {
    n: number;
    highlightValue: number | null;
    onHighlightChange: (next: number | null) => void;
    onFillCandidates: () => void;
}
/**
 * The tools that belong to Skyscrapers' number entry, under the number pad:
 * Fill memo, which writes every possible candidate into the empty cells, and
 * Highlight, which marks one digit across the board. Unlike the controls in
 * `CommonControls`, they only make sense for a puzzle filled with numbers.
 */
export declare function SkyscrapersTools({ n, highlightValue, onHighlightChange, onFillCandidates, }: SkyscrapersToolsProps): import("react").JSX.Element;
export {};
