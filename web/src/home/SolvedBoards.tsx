import { Board } from "../../players/guchopa";
import type { ReactNode } from "react";
import { useGuchopaTheme } from "../appearance";
import { useText } from "../i18n/language";
import Stamp from "../Stamp";
import { cluesOf, EXAMPLE_BOARD } from "./example";
import { PUZZLE, SOLUTION } from "./guchopa-2-example";
import SkyscrapersBoard from "./SkyscrapersBoard";
import ZebraLoopExample from "./ZebraLoopExample";

/**
 * The top page's picture of what the site is: a solved board of each genre,
 * each on a sheet of paper, with the stamp that a puzzle solved today gets. The
 * boards aren't any day's puzzles, so they give nothing away.
 */
export default function SolvedBoards({
  date,
  className,
}: {
  /** Today's date, `YYYY-MM-DD`, or null until the page knows it. */
  date: string | null;
  className: string;
}) {
  const t = useText();
  const theme = useGuchopaTheme();
  return (
    <div
      role="img"
      aria-label={t.home.solvedBoards}
      className={`relative aspect-[47/39] ${className}`}
    >
      <Sheet className="top-[5%] left-[3.5%] -rotate-7">
        <div className="flex h-full items-center py-[6%] pr-[9%] pl-[3%]">
          <ZebraLoopExample />
        </div>
      </Sheet>
      <Sheet className="top-[7%] left-[50%] rotate-6">
        <div className="p-[9%]">
          <Board
            puzzle={PUZZLE}
            cells={SOLUTION}
            interactive={false}
            theme={theme}
            // The sheet's color, since index.css gives the board the page's,
            // and cells small enough for the sheet on a phone.
            className="[--guchopa-cell-min:1rem]! dark:[--guchopa-color-bg:var(--color-slate-800)]!"
          />
        </div>
      </Sheet>
      <Sheet className="top-[40%] left-[24%] -rotate-2">
        <SkyscrapersBoard
          cells={EXAMPLE_BOARD}
          clues={cluesOf(EXAMPLE_BOARD)}
        />
      </Sheet>
      {/* On the corner of the sheet on top, where it hides little of the board.
          It comes down once the date is there. */}
      {date !== null && (
        <Stamp
          date={date}
          className="absolute top-[71%] left-[59%] w-[24%] -rotate-10 animate-stamp rounded-full bg-white/70 text-seal-500 motion-reduce:[animation-duration:0s] dark:bg-slate-800/70 dark:text-seal-400"
        />
      )}
    </div>
  );
}

function Sheet({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`absolute aspect-square w-[47%] rounded-lg border border-gray-200 bg-white shadow-md dark:border-slate-600 dark:bg-slate-800 dark:shadow-black/50 ${className}`}
    >
      {children}
    </div>
  );
}
