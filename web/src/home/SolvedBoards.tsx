import { Board } from "guchopa-player";
import type { ReactNode } from "react";
import { useGuchopaTheme } from "../appearance";
import { useText } from "../i18n/language";
import { SealMark } from "../Logo";
import { PUZZLE, SOLUTION } from "./guchopa-example";
import SkyscrapersBoard from "./SkyscrapersBoard";

/**
 * The top page's picture of what the site is: a solved board of each genre,
 * each on a sheet of paper, stamped with the site's seal. The boards aren't
 * any day's puzzles, so they give nothing away.
 */
export default function SolvedBoards({ className }: { className: string }) {
  const t = useText();
  const theme = useGuchopaTheme();
  return (
    <div
      role="img"
      aria-label={t.home.solvedBoards}
      className={`relative aspect-[40/33] ${className}`}
    >
      <Sheet className="top-[5%] left-[41.5%] rotate-6">
        <div className="p-[9%]">
          <Board
            puzzle={PUZZLE}
            cells={SOLUTION}
            interactive={false}
            theme={theme}
            // The sheet's color, since index.css gives the board the page's.
            className="dark:[--guchopa-color-bg:var(--color-slate-800)]!"
          />
        </div>
      </Sheet>
      <Sheet className="top-[26%] left-[3%] -rotate-4">
        <SkyscrapersBoard />
      </Sheet>
      {/* The seal, in the corner of the sheet on top, as a painter's seal is
          (落款). */}
      <SealMark className="absolute top-[80.5%] left-[48.5%] w-[11.5%] -rotate-8 opacity-90 mix-blend-multiply dark:mix-blend-normal" />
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
      className={`absolute aspect-square w-[55%] rounded-lg border border-gray-200 bg-white shadow-md dark:border-slate-600 dark:bg-slate-800 dark:shadow-black/50 ${className}`}
    >
      {children}
    </div>
  );
}
