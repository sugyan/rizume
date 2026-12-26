import { RI } from "./ri";

/**
 * The site's mark: 理 in white on a vermilion seal (朱印). The seal is a square
 * with round corners, unlike the round stamp (Stamp.tsx), so that 理 is large
 * enough for the 16 pixels of a browser's tab. public/favicon.svg is the same
 * drawing, and public/apple-touch-icon.png the same character on a full square of
 * the color, which phones cut to their own shape.
 */
export function SealMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={className}>
      <rect width="60" height="60" rx="14" className="fill-seal-500" />
      <path
        d={RI}
        transform="translate(4.9 4.6) scale(1.28)"
        className="fill-white"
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
