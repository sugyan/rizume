const CELL = 40;
/** Room for the clues on each side. */
const MARGIN = 30;

/** A number of the board or around it. Null is an empty place. */
type Value = number | null;

/** A Skyscrapers board with its clues around it, for a picture. */
export default function SkyscrapersBoard({
  cells,
  given = () => false,
  clues,
}: {
  cells: readonly (readonly Value[])[];
  /** Whether the puzzle came with the number of a cell. */
  given?: (row: number, column: number) => boolean;
  clues: Record<"top" | "bottom" | "left" | "right", readonly Value[]>;
}) {
  const n = cells.length;
  const size = n * CELL;
  const center = (i: number) => MARGIN + i * CELL + CELL / 2;
  const clue = (x: number, y: number, value: Value, key: string) => (
    <text
      key={key}
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      className="fill-gray-500 text-[15px] font-medium dark:fill-slate-400"
    >
      {value}
    </text>
  );

  return (
    <svg
      viewBox={`0 0 ${size + 2 * MARGIN} ${size + 2 * MARGIN}`}
      aria-hidden="true"
    >
      <rect
        x={MARGIN}
        y={MARGIN}
        width={size}
        height={size}
        className="fill-board-bg dark:fill-board-bg-dark"
      />
      <g className="stroke-board-border dark:stroke-board-border-dark">
        {Array.from({ length: n - 1 }, (_, i) => {
          const at = MARGIN + (i + 1) * CELL;
          return (
            <g key={i}>
              <line x1={at} y1={MARGIN} x2={at} y2={MARGIN + size} />
              <line x1={MARGIN} y1={at} x2={MARGIN + size} y2={at} />
            </g>
          );
        })}
        <rect
          x={MARGIN}
          y={MARGIN}
          width={size}
          height={size}
          fill="none"
          strokeWidth={1.5}
        />
      </g>
      {cells.map((row, r) =>
        row.map((value, c) => (
          <text
            key={`${r}-${c}`}
            x={center(c)}
            y={center(r)}
            textAnchor="middle"
            dominantBaseline="central"
            className={`text-[21px] font-semibold ${given(r, c) ? "fill-gray-900 dark:fill-slate-100" : "fill-blue-600 dark:fill-blue-400"}`}
          >
            {value}
          </text>
        )),
      )}
      {clues.top.map((v, i) => clue(center(i), MARGIN / 2, v, `t${i}`))}
      {clues.bottom.map((v, i) =>
        clue(center(i), MARGIN + size + MARGIN / 2, v, `b${i}`),
      )}
      {clues.left.map((v, i) => clue(MARGIN / 2, center(i), v, `l${i}`))}
      {clues.right.map((v, i) =>
        clue(MARGIN + size + MARGIN / 2, center(i), v, `r${i}`),
      )}
    </svg>
  );
}
