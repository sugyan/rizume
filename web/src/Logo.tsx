/**
 * 理, the first character of 理詰め, in a square of 40. It is made of lines
 * with round ends, as a pen writes it: the strokes rise, 王 ends in a flick
 * towards 里, and the foot of 里 reaches under it. The mark and the stamp
 * (Stamp.tsx) are drawn with it.
 */
export const RI =
  "M.4 4.7 12.8 2.7M1.4 16.6 12 14.8M6.9 3.7C6.9 12 6.7 21 6.4 30" +
  "M0 33.2C5 31.6 9.4 29.2 13.4 26M20 3.6C26 2.6 31.2 1.8 36.4 1.3" +
  "C39.2 1 40.2 2.2 39.9 4.8 39.3 9.8 38.3 14.5 36.8 19.4" +
  "C31.6 19.7 26.6 20.2 21.6 20.9 20.4 15.4 19.8 9.6 20 3.6z" +
  "M20.6 12.3C26.6 11.3 32.4 10.6 38.8 10.2M29.8 2.2C29.9 14 29.7 26 29.5 37.6" +
  "M20.4 30.2C26 29.3 31.6 28.7 37.4 28.4M13.6 39.2C22 37.8 31.6 37.2 40.6 37.7";

/**
 * The site's mark: 理 in white on a round vermilion seal (朱印), like the stamp.
 * public/favicon.svg is the same drawing, and public/apple-touch-icon.png the
 * same character on a square of the color.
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
      <circle cx="30" cy="30" r="30" className="fill-seal-500" />
      <path
        d={RI}
        transform="translate(13.2 13.2) scale(.84)"
        strokeWidth="4.6"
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
      {/* The narrowest phones have no room for the name beside the header's
          links. */}
      <span className="max-[360px]:sr-only">Rizume</span>
    </a>
  );
}
