import { useState } from "react";

/** The tiles' colors. Vermilion is the visitor's own. */
const TILES = [
  "fill-brand-500",
  "fill-teal-600",
  "fill-amber-600",
  "fill-violet-500",
  "fill-sky-600",
  "fill-stone-500",
];
const MY_TILE = "fill-seal-500";

/** The `index`th order of `values`, of all their orders. */
function permutation(values: readonly number[], index: number): number[] {
  if (values.length === 0) return [];
  const first = index % values.length;
  return [
    values[first],
    ...permutation(
      values.filter((_, i) => i !== first),
      Math.floor(index / values.length),
    ),
  ];
}

/** A number that `id` always gives, spread out enough to pick a mark by. */
function hash(id: string): number {
  let value = 0;
  for (const char of id) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

/**
 * A mark for one player: four buildings, 1 to 4 stories high, on a colored
 * tile. `id`, an id such as a play's, picks their order and the color, so
 * anonymous players look like different people and not like one name repeated.
 */
export function PlayerMark({
  id,
  mine = false,
  className,
}: {
  id: string;
  mine?: boolean;
  className?: string;
}) {
  const seed = hash(id);
  const heights = permutation([1, 2, 3, 4], seed % 24);
  const tile = mine ? MY_TILE : TILES[Math.floor(seed / 24) % TILES.length];
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" className={tile} />
      <Buildings heights={heights} className="fill-white" />
    </svg>
  );
}

/**
 * A player: their icon, or the mark that `id` picks when there is none to
 * show. `icons` are the icon's addresses, in the order to try them.
 */
export function PlayerIcon({
  icons,
  id,
  mine,
  className,
}: {
  icons: readonly string[];
  id: string;
  mine?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(0);
  if (failed >= icons.length) {
    return <PlayerMark id={id} mine={mine} className={className} />;
  }
  return (
    <img
      src={icons[failed]}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(failed + 1)}
      className={`rounded-full bg-gray-200 object-cover dark:bg-slate-700 ${className}`}
    />
  );
}

/** The mark of the player's usual time: only an outline. */
export function UsualMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect
        x="0.75"
        y="0.75"
        width="22.5"
        height="22.5"
        rx="5.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 2.6"
      />
      <Buildings heights={[2, 3, 1, 4]} className="fill-current" />
    </svg>
  );
}

function Buildings({
  heights,
  className,
}: {
  heights: readonly number[];
  className: string;
}) {
  return heights.map((height, i) => (
    <rect
      key={i}
      x={4.5 + i * 4}
      y={19 - height * 3.5}
      width="3"
      height={height * 3.5}
      className={className}
    />
  ));
}
