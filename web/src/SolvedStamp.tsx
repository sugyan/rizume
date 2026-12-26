import { useState } from "react";
import { siteDate } from "./daily";
import Stamp from "./Stamp";

/**
 * How the site celebrates a solved puzzle, the same way in every genre
 * (docs/design.md, 6.3): it stamps it, in the middle of the window, over the
 * player and not as a part of it. The stamp has a little paper of its own, so
 * that what is under it doesn't run into it.
 */
export default function SolvedStamp({
  date,
}: {
  /**
   * The date of a daily puzzle, whose result then covers the stamp. Without
   * one, as in free play, it is today's stamp, and goes away by itself.
   */
  date?: string;
}) {
  const [today] = useState(() => siteDate(Date.now()));
  return (
    <Stamp
      date={date ?? today}
      className={
        "pointer-events-none fixed top-2/5 left-1/2 z-20 w-[clamp(9.5rem,40vmin,13rem)] -translate-1/2 -rotate-8 rounded-full bg-white/70 text-seal-500 dark:bg-slate-900/70 dark:text-seal-400 " +
        (date
          ? "animate-stamp motion-reduce:[animation-duration:0s]"
          : "animate-[stamp_380ms_500ms_both,stamp-fades_400ms_2300ms_forwards] motion-reduce:[animation-duration:0s,400ms]")
      }
    />
  );
}
