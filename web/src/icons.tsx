/**
 * Small line drawings, in the text's color unless a class says otherwise.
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

/** A gear, for the settings. */
export function GearIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <polygon
        points="10.6 5.3 10.7 2.9 13.3 2.9 13.4 5.3 15.7 6.3 17.5 4.7 19.3 6.5 17.7 8.3 18.7 10.6 21.1 10.7 21.1 13.3 18.7 13.4 17.7 15.7 19.3 17.5 17.5 19.3 15.7 17.7 13.4 18.7 13.3 21.1 10.7 21.1 10.6 18.7 8.3 17.7 6.5 19.3 4.7 17.5 6.3 15.7 5.3 13.4 2.9 13.3 2.9 10.7 5.3 10.6 6.3 8.3 4.7 6.5 6.5 4.7 8.3 6.3"
        {...STROKE}
      />
      <circle cx="12" cy="12" r="2.75" {...STROKE} />
    </svg>
  );
}

/** A globe, for the page's language. */
export function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="8.5" {...STROKE} />
      <path
        d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5s1.2-6 3.6-8.5Z"
        {...STROKE}
      />
    </svg>
  );
}

/** A triangle: play, or a replay to watch. */
export function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M8.5 5.6v12.8a.8.8 0 0 0 1.2.7l10-6.4a.8.8 0 0 0 0-1.4l-10-6.4a.8.8 0 0 0-1.2.7Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Two bars: pause. */
export function PauseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
    </svg>
  );
}

/** A triangle against a bar: one step on. Turned around, one step back. */
export function StepIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M6 5.5v13l9-6.5ZM16 5.5h2v13h-2z" fill="currentColor" />
    </svg>
  );
}

/** A padlock: for nobody else. */
export function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="5" y="10.5" width="14" height="10" rx="2" {...STROKE} />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" {...STROKE} />
    </svg>
  );
}
