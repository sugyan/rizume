import { cluesOf, EXAMPLE_BOARD } from "./example";

const CELL = 40;
/** Room for the clues on each side. */
const MARGIN = 30;

/** The solved example board with its clues around it. */
export default function SkyscrapersBoard() {
  const n = EXAMPLE_BOARD.length;
  const clues = cluesOf(EXAMPLE_BOARD);
  const size = n * CELL;
  const center = (i: number) => MARGIN + i * CELL + CELL / 2;
  const clue = (x: number, y: number, value: number, key: string) => (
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
      {EXAMPLE_BOARD.map((row, r) =>
        row.map((value, c) => (
          <text
            key={`${r}-${c}`}
            x={center(c)}
            y={center(r)}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-blue-600 text-[21px] font-semibold dark:fill-blue-400"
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
