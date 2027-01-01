import Stamp from "./Stamp";

/**
 * How the site celebrates a solved puzzle, the same way in every genre
 * (docs/design.md, 6.3): it stamps it with `date`, in the middle of the window,
 * over the player and not as a part of it, until the result covers it. The stamp
 * has a little paper of its own, so that what is under it doesn't run into it.
 */
export default function SolvedStamp({ date }: { date: string }) {
  return (
    <Stamp
      date={date}
      className="pointer-events-none fixed top-2/5 left-1/2 z-20 w-[clamp(9.5rem,40vmin,13rem)] -translate-1/2 -rotate-8 animate-stamp rounded-full bg-white/70 text-seal-500 motion-reduce:[animation-duration:0s] dark:bg-slate-900/70 dark:text-seal-400"
    />
  );
}
