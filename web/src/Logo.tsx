/**
 * 理, the first character of 理詰め, in a square of 40. It is made of lines
 * with round ends, in the proportions of a rounded typeface: 王 is lower than
 * 里 and ends in a stroke that rises, and the foot of 里 reaches under it.
 */
const RI =
  "M0 1.4h13M.4 15h12.2M0 32.6l13-3.4M6.5 1.4v29.5" +
  "M23.2 0h12.2A3.6 3.6 0 0 1 39 3.6V16a3.6 3.6 0 0 1-3.6 3.6H23.2" +
  "a3.6 3.6 0 0 1-3.6-3.6V3.6A3.6 3.6 0 0 1 23.2 0z" +
  "M19.6 9.8H39M29.3 0v40M19.6 29.8H39M15 40h25";

/**
 * The site's mark: 理 in white on a vermilion square with round corners, like a
 * seal (朱印). The stamp (Stamp.tsx) has the same outline and the same kind of
 * lines. public/favicon.svg is the same drawing, and
 * public/apple-touch-icon.png is it without the corners.
 */
export function SealMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 60"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="60" height="60" rx="13" className="fill-seal-500" />
      <path
        d={RI}
        transform="translate(10.4 10.4) scale(.98)"
        strokeWidth="4.7"
        className="stroke-white"
      />
    </svg>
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
