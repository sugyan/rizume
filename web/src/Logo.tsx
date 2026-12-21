/**
 * The site's mark: 理, the first character of 理詰め, drawn from straight bars
 * on a vermilion seal (朱印). The right half of 理 starts with 田, a 2×2
 * grid. public/favicon.svg is the same drawing.
 *
 * A first version, while the logo is still being chosen.
 */
export function SealMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <Seal />
    </svg>
  );
}

/** {@link SealMark}'s shapes on a 32×32 grid, to draw inside another SVG. */
export function Seal() {
  return (
    <>
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        className="fill-seal-500"
      />
      <g className="fill-white">
        {/* 王, the left half */}
        <rect x="5.4" y="6.6" width="7.2" height="2.5" />
        <rect x="5.9" y="14.3" width="6.2" height="2.5" />
        <rect x="5" y="22.9" width="8" height="2.5" />
        <rect x="7.75" y="6.6" width="2.5" height="17.6" />
        {/* 里, the right half: 田 above 土 */}
        <rect x="14.6" y="5.8" width="12.4" height="2.5" />
        <rect x="14.6" y="10.25" width="12.4" height="2.5" />
        <rect x="14.6" y="14.7" width="12.4" height="2.5" />
        <rect x="14.6" y="5.8" width="2.5" height="11.4" />
        <rect x="19.55" y="5.8" width="2.5" height="11.4" />
        <rect x="24.5" y="5.8" width="2.5" height="11.4" />
        <rect x="19.55" y="17" width="2.5" height="8" />
        <rect x="15.6" y="19.9" width="10.4" height="2.5" />
        <rect x="14.2" y="24.6" width="13.2" height="2.5" />
      </g>
    </>
  );
}

/** The mark and the site's name, linking to the top page. */
export function SiteLogo() {
  return (
    <a
      href="/"
      className="flex shrink-0 items-center gap-2 rounded-md text-lg font-bold tracking-tight"
    >
      <SealMark className="size-7" />
      Rizume
    </a>
  );
}
