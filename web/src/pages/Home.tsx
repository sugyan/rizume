import { useState, type ReactNode } from "react";
import { HowToPlayModal } from "skyscrapers-player";
import { formatDayStart } from "../daily";
import ExampleBoard from "../home/ExampleBoard";
import SightLine from "../home/SightLine";
import TodayPuzzles from "../home/TodayPuzzles";
import {
  BookmarkIcon,
  CalendarIcon,
  SolvedIcon,
  StopwatchIcon,
} from "../home/icons";
import { useNow } from "../use-daily";

const PRIMARY =
  "inline-flex items-center justify-center rounded-lg bg-brand-700 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-400";
const SECONDARY =
  "inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-700";
const LINK =
  "font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:decoration-brand-700 dark:text-brand-300 dark:decoration-brand-600 dark:hover:decoration-brand-300";
const NOTE = "text-gray-600 dark:text-slate-400";

/**
 * The top page, at /: what the site is, today's puzzles, and what each genre
 * is about.
 */
export default function Home() {
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const howToPlay = () => setShowHowToPlay(true);
  return (
    <main>
      <Hero onShowHowToPlay={howToPlay} />
      <div className="mx-auto max-w-5xl space-y-16 px-5 pb-16 sm:space-y-20">
        <TodayPuzzles />
        <Skyscrapers onShowHowToPlay={howToPlay} />
        <Features />
      </div>
      {showHowToPlay && (
        <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
      )}
    </main>
  );
}

/** What the site is, beside a solved board. */
function Hero({ onShowHowToPlay }: { onShowHowToPlay: () => void }) {
  return (
    // Graph paper behind the board, fading out toward the edges.
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-brand-100)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-brand-100)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)] dark:bg-[linear-gradient(to_right,var(--color-slate-800)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-slate-800)_1px,transparent_1px)]"
      />
      <div className="relative mx-auto grid max-w-5xl items-center gap-6 px-5 pt-8 pb-10 sm:gap-8 sm:pt-14 md:grid-cols-[1fr_auto] md:gap-12 md:pb-16">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-balance text-gray-900 sm:text-5xl dark:text-white">
            Daily puzzles, solved by pure logic.
          </h1>
          <p className={`mt-4 max-w-xl text-pretty sm:mt-5 sm:text-lg ${NOTE}`}>
            Every day brings new puzzles, the same for everyone. Each one has a
            single answer that you can reach step by step, without guessing:{" "}
            <i>rizume</i> (<span lang="ja">理詰め</span>) in Japanese.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-7">
            <a href="/skyscrapers" className={PRIMARY}>
              Play today's puzzles
            </a>
            <button
              type="button"
              onClick={onShowHowToPlay}
              className={SECONDARY}
            >
              How to play
            </button>
          </div>
        </div>
        <ExampleBoard className="mx-auto w-52 sm:w-64 md:w-72" />
      </div>
    </div>
  );
}

/** The one genre so far: its rules, drawn, and where to play it. */
function Skyscrapers({ onShowHowToPlay }: { onShowHowToPlay: () => void }) {
  return (
    <section
      aria-labelledby="skyscrapers"
      className="grid items-center gap-8 rounded-2xl border border-gray-200 p-6 sm:p-8 md:grid-cols-2 dark:border-slate-700"
    >
      <div>
        <p className="text-sm font-semibold text-seal-600 dark:text-seal-400">
          The first genre
        </p>
        <h2 id="skyscrapers" className="mt-1 text-2xl font-bold tracking-tight">
          Skyscrapers
        </h2>
        <p className={`mt-3 text-pretty ${NOTE}`}>
          Fill the grid with buildings from 1 to <i>N</i> stories high, one of
          each height in every row and every column. A number outside the grid
          says how many buildings you can see from there: a taller building
          hides the shorter ones behind it.
        </p>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={onShowHowToPlay}
            className={`cursor-pointer ${LINK}`}
          >
            How to play
          </button>
          <a href="/skyscrapers" className={LINK}>
            Today's puzzles
          </a>
          <a href="/skyscrapers/free" className={LINK}>
            Free play, up to 8×8
          </a>
        </p>
      </div>
      <figure>
        <SightLine className="mx-auto w-full max-w-xs" />
        <figcaption className={`mt-3 text-center text-sm ${NOTE}`}>
          From the left you see the 2 and the 4. The 1 and the 3 hide behind
          taller buildings, so the clue is 2.
        </figcaption>
      </figure>
    </section>
  );
}

/** What playing here is like. */
function Features() {
  // The time only moves with daylight saving time, so a look every hour is
  // plenty.
  const now = useNow(3_600_000);
  const dayStart = formatDayStart(now);
  return (
    <section aria-labelledby="features">
      <h2 id="features" className="text-xl font-bold tracking-tight">
        How Rizume works
      </h2>
      <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        <Feature
          icon={<CalendarIcon className="size-6" />}
          title="A new set every day"
        >
          New puzzles come out every day at {dayStart} your time, from a quick
          4×4 to a tough 6×6. Everyone gets the same ones.
        </Feature>
        <Feature
          icon={<SolvedIcon className="size-6" />}
          title="Logic, not luck"
        >
          Every puzzle has exactly one answer, and reasoning alone gets you
          there. Stuck? A hint explains the next step.
        </Feature>
        <Feature
          icon={<BookmarkIcon className="size-6" />}
          title="Keep your streak"
        >
          Play without an account. Log in with Bluesky to keep your records on
          every device.
        </Feature>
        <Feature
          icon={<StopwatchIcon className="size-6" />}
          title="Compare and replay"
          soon
        >
          See how your time stacks up, and watch how other players solved the
          same puzzle.
        </Feature>
      </ul>
    </section>
  );
}

function Feature({
  icon,
  title,
  soon = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  soon?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
        {icon}
      </span>
      <div>
        <h3 className="font-semibold">
          {title}
          {soon && (
            <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 align-middle text-xs font-medium text-gray-600 dark:bg-slate-800 dark:text-slate-400">
              Coming soon
            </span>
          )}
        </h3>
        <p className={`mt-1 text-pretty ${NOTE}`}>{children}</p>
      </div>
    </li>
  );
}
