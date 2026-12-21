import { useText } from "../i18n/language";
import {
  EXAMPLE_BOARD,
  EXAMPLE_ROW,
  visibility,
  visibleCount,
} from "./example";

const WIDTH = 44;
const GAP = 12;
const UNIT = 22;
const LEFT = 58;
const GROUND = 132;

/**
 * One row of the example board seen from its left end, as buildings: the
 * ones that can be seen stand out, and the ones hidden behind a taller one
 * are faint. The clue on the left counts the ones that stand out.
 */
export default function SightLine({ className }: { className?: string }) {
  const t = useText();
  const heights = EXAMPLE_BOARD[EXAMPLE_ROW];
  const visible = visibility(heights);
  const right = LEFT + heights.length * (WIDTH + GAP) - GAP;
  return (
    <svg
      viewBox={`0 0 ${right + 12} ${GROUND + 24}`}
      role="img"
      aria-label={t.home.sightLine(heights, visibleCount(heights))}
      className={className}
    >
      <text
        x={16}
        y={GROUND - 14}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-gray-700 text-[22px] font-semibold dark:fill-slate-200"
      >
        {visibleCount(heights)}
      </text>
      <path
        d={`M30 ${GROUND - 14}h12m-4-4 4 4-4 4`}
        fill="none"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-gray-400 dark:stroke-slate-500"
      />
      {heights.map((height, i) => {
        const x = LEFT + i * (WIDTH + GAP);
        const top = GROUND - height * UNIT;
        return (
          <g key={i}>
            <rect
              x={x}
              y={top}
              width={WIDTH}
              height={height * UNIT}
              rx={2}
              className={
                visible[i]
                  ? "fill-brand-700 dark:fill-brand-400"
                  : "fill-gray-200 dark:fill-slate-700"
              }
            />
            {visible[i] &&
              Array.from({ length: height * 2 - 1 }, (_, w) => (
                <g key={w} className="fill-white/35 dark:fill-brand-950/30">
                  <rect x={x + 10} y={top + 8 + w * 11} width={8} height={5} />
                  <rect x={x + 26} y={top + 8 + w * 11} width={8} height={5} />
                </g>
              ))}
            <text
              x={x + WIDTH / 2}
              y={GROUND + 14}
              textAnchor="middle"
              dominantBaseline="central"
              className={
                visible[i]
                  ? "fill-gray-900 text-[14px] font-semibold dark:fill-slate-100"
                  : "fill-gray-400 text-[14px] dark:fill-slate-500"
              }
            >
              {height}
            </text>
          </g>
        );
      })}
      <line
        x1={LEFT - 6}
        y1={GROUND}
        x2={right + 6}
        y2={GROUND}
        strokeWidth={1.5}
        className="stroke-gray-300 dark:stroke-slate-600"
      />
    </svg>
  );
}
