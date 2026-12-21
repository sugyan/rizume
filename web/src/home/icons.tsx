/**
 * Small line drawings for the top page, in the text's color unless a class
 * says otherwise.
 */

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** An n×n grid: a puzzle's board, at a size a tier can be told by. */
export function GridIcon({ n, className }: { n: number; className?: string }) {
  const step = 18 / n;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="1.5" {...STROKE} />
      {Array.from({ length: n - 1 }, (_, i) => {
        const at = 3 + (i + 1) * step;
        return (
          <path
            key={i}
            d={`M${at} 3v18M3 ${at}h18`}
            {...STROKE}
            strokeWidth={0.9}
          />
        );
      })}
    </svg>
  );
}

/** A flame, for a streak. */
export function FlameIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M12 2.8c.5 2.9-.9 4.6-2.4 6.2C8 10.7 6.5 12.4 6.5 15a5.5 5.5 0 0 0 11 0c0-2.3-1-4.1-2.3-5.4-.2 1.4-.9 2.4-1.9 2.9.5-3.4-.2-7-1.3-9.7Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** A day on a calendar. */
export function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" {...STROKE} />
      <path d="M3.5 10h17M8 3v4M16 3v4" {...STROKE} />
      <rect x="13" y="13" width="4" height="4" rx="0.5" fill="currentColor" />
    </svg>
  );
}

/** A grid with a check: a puzzle worked out. */
export function SolvedIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" {...STROKE} />
      <path d="m8 12.5 3 3 5-6.5" {...STROKE} />
    </svg>
  );
}

/** A stopwatch, for times to compare. */
export function StopwatchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="13.5" r="7" {...STROKE} />
      <path d="M12 13.5V10M10 3h4M12 3v3.5M18.5 6.5l-1.5 1.5" {...STROKE} />
    </svg>
  );
}

/** A record kept: a bookmark. */
export function BookmarkIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M6.5 3.5h11v17L12 16.5l-5.5 4Z" {...STROKE} />
    </svg>
  );
}
