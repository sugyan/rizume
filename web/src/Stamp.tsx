import { useId } from "react";
import { RI } from "./ri";

/** SOLVED, 10 high and 54.9 wide, in lines with round ends. */
const SOLVED =
  "M5 1.5A2.55 2.4 0 1 0 2.7 4.8 2.7 2.6 0 1 1 .2 8.4" +
  "M10 3.2a3.2 3.2 0 0 1 6.4 0v3.6a3.2 3.2 0 0 1-6.4 0zM21 0v10h4.6" +
  "M28.6 0l3.3 10L35.2 0M44.3 0h-5v10h5M39.3 4.9h4.3" +
  "M48.9 0h2.2a3.8 3.8 0 0 1 3.8 3.8v2.4a3.8 3.8 0 0 1-3.8 3.8h-2.2z";

/**
 * The width and the lines of each character, 10 high: those of a date, and
 * those of RIZUME, which the site's link card has in its place.
 */
const CHARACTERS: Record<string, [width: number, lines: string]> = {
  "0": [5.4, "M0 3a2.7 3 0 0 1 5.4 0v4a2.7 3 0 0 1-5.4 0z"],
  "1": [2.4, "M0 2 2.4 0v10"],
  "2": [5.6, "M0 2.6A2.7 2.8 0 0 1 5.4 2.9C5.3 5.6 1 7.8 0 10h5.6"],
  "3": [5.2, "M.1 1.7A2.5 2.5 0 1 1 2.5 4.9 2.7 2.5 0 1 1 0 8.3"],
  "4": [6, "M4.2 10V0L0 7h6"],
  "5": [5.2, "M4.8 0H.6L.3 4.7A2.7 3.1 0 1 1 .1 8.4"],
  "6": [5.4, "M4.2 0C2 .5 0 3 0 7a2.7 3 0 0 0 5.4 0A2.7 3 0 0 0 0 7"],
  "7": [5.2, "M0 0h5.2L1.8 10"],
  "8": [
    5.4,
    "M2.7 0a2.3 2.4 0 0 1 0 4.8 2.3 2.4 0 0 1 0-4.8z" +
      "M2.7 4.8a2.7 2.6 0 0 1 0 5.2 2.7 2.6 0 0 1 0-5.2z",
  ],
  "9": [5.4, "M1.2 10C3.4 9.5 5.4 7 5.4 3A2.7 3 0 0 0 0 3a2.7 3 0 0 0 5.4 0"],
  // A date has dots on a stamp.
  "-": [0, "M0 10h.01"],
  R: [5.6, "M0 10V0h2.9a2.7 2.7 0 0 1 0 5.4H0M2.6 5.4 5.6 10"],
  I: [0, "M0 0v10"],
  Z: [5.4, "M0 0h5.4L0 10h5.4"],
  U: [5.8, "M0 0v6.8a2.9 3.2 0 0 0 5.8 0V0"],
  M: [7.4, "M0 10V0l3.7 6.4L7.4 0v10"],
  E: [4.8, "M4.8 0H0v10h4.8M0 4.9h4.2"],
};
/** From the lines of a character to those of the next. */
const GAP = 3.6;

/** The characters of a date side by side, with 0 in the middle. */
function layOut(date: string): { x: number; lines: string }[] {
  let end = 0;
  const characters = [...date].map((character) => {
    const [width, lines] = CHARACTERS[character];
    const x = end;
    end += width + GAP;
    return { x, lines };
  });
  const middle = (end - GAP) / 2;
  return characters.map(({ x, lines }) => ({ x: x - middle, lines }));
}

/** Spots where the ink didn't take, small ones and larger ones. */
const WORN = [
  "M8.4 37.2h.4M9.7 8.5h.1M57.3 20.4h.2M14.3 52.4v.4M23.8 5.7h.1M2.5 36.7h.3" +
    "M17.3 56.6h.2M7.5 11.9h.2M8.5 14.3h.2M36.4 58h.1M4.6 22.5h.2M50 23.4h.1" +
    "M30.6 36.6h.2M59.3 25.6v.2M46.6 53.4h.1M3 24.6v.3",
  "M59.2 33.6v.5M1.8 27.6l.2.6M9.3 22.3v.4M19 3.3v.7M6 36.4l.4.3" +
    "M38.6 55.4v.4M11 53.4l.4-.3M56.5 42.6h.3M41 38.4l.4.3M2.3 42.6l.5.3" +
    "M35 58.7h.3",
];

/**
 * The site's stamp: a round date stamp (日付印) with the mark's 理, a puzzle's
 * date and SOLVED, for those who can't read 理. The site presses it on a solved
 * puzzle, whatever its genre (docs/design.md, 6.3). Its ink is the text color.
 */
export default function Stamp({
  date,
  className,
}: {
  /** YYYY-MM-DD, or RIZUME where a stamp is for no day. */
  date: string;
  className?: string;
}) {
  const worn = useId();
  return (
    <svg
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <mask id={worn} stroke="#000">
        <path d="M0 0h60v60H0z" fill="#fff" stroke="none" />
        <path d={WORN[0]} strokeWidth=".8" />
        <path d={WORN[1]} strokeWidth="1.3" />
      </mask>
      <g mask={`url(#${worn})`}>
        <circle cx="30" cy="30" r="28.75" strokeWidth="2.5" />
        <path d="M2 23h56M2 37h56" strokeWidth="1.6" />
        <path
          d={RI}
          transform="translate(21.3 4.2) scale(.435)"
          fill="currentColor"
          stroke="none"
        />
        <g transform="translate(30 26.8) scale(.64)" strokeWidth="2.4">
          {layOut(date).map(({ x, lines }, i) => (
            <path key={i} d={lines} transform={`translate(${x})`} />
          ))}
        </g>
        <path
          d={SOLVED}
          transform="translate(13 41.9) scale(.62)"
          strokeWidth="2.8"
        />
      </g>
    </svg>
  );
}
