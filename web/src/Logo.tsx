import { RI } from "./ri";

/**
 * The site's mark: 理 in white on a round vermilion seal (朱印), like the stamp.
 * public/favicon.svg is the same drawing with a larger 理, for the 16 pixels of a
 * tab, and public/apple-touch-icon.png the same character on a square of the
 * color.
 */
export function SealMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={className}>
      <circle cx="30" cy="30" r="30" className="fill-seal-500" />
      <path
        d={RI}
        transform="translate(10.9 11.4) scale(.96)"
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
