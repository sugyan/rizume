import { Seal } from "../Logo";
import { useText } from "../i18n/language";
import { cluesOf, EXAMPLE_BOARD } from "./example";

const CELL = 40;
/** Room for the clues on each side. */
const MARGIN = 30;
/** The seal's size, and how far it reaches over the board's corner. */
const SEAL = 44;
const OVERLAP = 8;

/**
 * A solved 4×4 Skyscrapers board with its clues, stamped with the site's
 * seal: the top page's picture of what the site is. It isn't any day's
 * puzzle, so it gives nothing away.
 */
export default function ExampleBoard({ className }: { className?: string }) {
  const t = useText();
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
      viewBox={`0 0 ${MARGIN + size + SEAL} ${MARGIN + size + SEAL}`}
      role="img"
      aria-label={t.home.exampleBoard(n)}
      className={className}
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
      {/* The seal, in the corner as a painter's seal is (落款), past the
          clues and just over the board. */}
      <g
        transform={`translate(${MARGIN + size - OVERLAP} ${MARGIN + size - OVERLAP}) scale(${SEAL / 32}) rotate(-8 16 16)`}
        className="opacity-90 mix-blend-multiply dark:mix-blend-normal"
      >
        <Seal />
      </g>
    </svg>
  );
}
