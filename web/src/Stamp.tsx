import { useId } from "react";

/** RIZUME and SOLVED, 10.5 high and 42.8 wide, in lines with round ends. */
const RIZUME =
  "M0 10.5V0h2.4a2.1 2.75 0 0 1 0 5.5H0M2.4 5.5l2.2 5M8.4 0v10.5" +
  "M12.2 0h4.5l-4.5 10.5h4.5M20.5 0v7.4a2.4 3.1 0 0 0 4.8 0V0" +
  "M29.1 10.5V0l3 6.5 3-6.5v10.5M42.8 0h-4v10.5h4M38.8 5.1h3.4";
const SOLVED =
  "M3.9 1.6A2 2.5 0 1 0 2.1 5 2.1 2.7 0 1 1 .2 8.8" +
  "M7.8 3.4a2.5 3.4 0 0 1 5 0v3.7a2.5 3.4 0 0 1-5 0zM16.4 0v10.5H20" +
  "M22.3 0l2.6 10.5L27.5 0M34.5 0h-3.9v10.5h3.9M30.6 5.1H34" +
  "M38.1 0h1.7a3 4 0 0 1 3 4v2.5a3 4 0 0 1-3 4h-1.7z";

/** The width and the lines of each character of a date, 10 high. */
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
};
/** From the lines of a character to those of the next. */
const GAP = 3.3;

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
  "M14.2 .9h.2M23.7 2.5h.3M41.5 .7h.2M47.9 2.3h.1M59.1 14.6v.2M57.5 20.3v.3" +
    "M59.2 33.4v.1M57.8 46.8v.3M44.7 59.1h.3M36.1 57.6h.1M22.4 59h.2" +
    "M.9 44.2v.2M2.5 37.1v.1M.7 25.3v.4M2.4 13.2v.2M9.6 22.8h.2M46.1 23.6h.1" +
    "M31.4 36.5h.2",
  "M4.3 5.9l.3-.3M33.2 .9v.4M59 27.2l.2.4M55.9 55l.3-.3M28.9 58.9h.5" +
    "M12.6 57.8l.4.2M1.2 31.2v.5M4.4 54.4l.3.4M52.6 37l.4.2",
];

/**
 * The site's stamp: a date stamp (日付印) in the outline of the site's mark,
 * with the site's name, a puzzle's date and SOLVED, so that it needs no
 * Japanese. The site presses it on a solved puzzle, whatever its genre
 * (docs/design.md, 6.3). Its ink is the text color.
 */
export default function Stamp({
  date,
  className,
}: {
  /** YYYY-MM-DD. */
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
        <rect
          x="1.35"
          y="1.35"
          width="57.3"
          height="57.3"
          rx="11.65"
          strokeWidth="2.7"
        />
        <path d="M2 23.2h56M2 36.8h56" strokeWidth="1.6" />
        <path d={RIZUME} transform="translate(8.6 7.9)" strokeWidth="2.5" />
        <g transform="translate(30 26.8) scale(.64)" strokeWidth="2.4">
          {layOut(date).map(({ x, lines }, i) => (
            <path key={i} d={lines} transform={`translate(${x})`} />
          ))}
        </g>
        <path d={SOLVED} transform="translate(8.6 41.6)" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
