/**
 * 理, the first character of 理詰め, in a square of 40: 王 on the left and 里 on
 * the right, as in a seal's script (篆書). It is made of lines alone, with round
 * ends. The mark and the stamp (Stamp.tsx) are drawn with it.
 */
export const RI =
  "M0 0h11.6M0 20h11.6M0 40h11.6M5.8 0v40" +
  "M22.6 0h13A4.4 4.4 0 0 1 40 4.4v11.2a4.4 4.4 0 0 1-4.4 4.4h-13" +
  "a4.4 4.4 0 0 1-4.4-4.4V4.4A4.4 4.4 0 0 1 22.6 0z" +
  "M18.2 10H40M29.1 0v40M19 30h20.2M18.2 40H40";

/**
 * The site's mark: 理 in white on a round vermilion seal (朱印), which is the
 * stamp without its date. public/favicon.svg is the same drawing, and
 * public/apple-touch-icon.png the same character on a square of the color.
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
        strokeWidth="5.2"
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
