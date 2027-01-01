import type { ClueValue } from "../state/types";

type Direction = "top" | "bottom" | "left" | "right";

const arrows: Record<Direction, string> = {
  top: "↓",
  bottom: "↑",
  left: "→",
  right: "←",
};

interface ClueCellProps {
  value: ClueValue;
  direction: Direction;
  /** Whether its row or column is full and shows another number of buildings. */
  broken: boolean;
  /** Whether a hint goes by it. */
  hint: boolean;
  /** Whether a screen reader hears it with the cells instead. */
  hidden: boolean;
}

export function ClueCell({
  value,
  direction,
  broken,
  hint,
  hidden,
}: ClueCellProps) {
  const isVertical = direction === "top" || direction === "bottom";
  const size = isVertical ? "h-(--clue) w-(--cell)" : "h-(--cell) w-(--clue)";
  if (value === null) {
    return <div className={size} />;
  }

  // The fills of the cells: of one that breaks a rule, and of one in a hint.
  const fill = broken
    ? "bg-error-bg dark:bg-error-bg-dark text-red-700 dark:text-red-300"
    : hint
      ? "bg-amber-200 dark:bg-amber-700/50 text-gray-900 dark:text-slate-100"
      : "";

  const arrowEl = (
    <span className="text-xs/none opacity-50">{arrows[direction]}</span>
  );

  return (
    <div
      aria-hidden={hidden || undefined}
      className={`${size} flex items-center justify-center gap-px text-gray-500 dark:text-slate-400 font-medium ${isVertical ? "flex-col" : ""}`}
    >
      {(direction === "bottom" || direction === "right") && arrowEl}
      <span className={`text-xl/none -mx-1 px-1 rounded-md ${fill}`}>
        {value}
      </span>
      {(direction === "top" || direction === "left") && arrowEl}
    </div>
  );
}
