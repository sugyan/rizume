import { useState, type ReactNode } from "react";
import { HowToPlayModal } from "skyscrapers-player";
import { formatDayStart } from "../daily";
import { useLanguage, useText } from "../i18n/language";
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
  const t = useText();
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
            {t.common.tagline}
          </h1>
          <p className={`mt-4 max-w-xl text-pretty sm:mt-5 sm:text-lg ${NOTE}`}>
            {t.home.intro}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-7">
            <a href="/skyscrapers" className={PRIMARY}>
              {t.home.play}
            </a>
            <button
              type="button"
              onClick={onShowHowToPlay}
              className={SECONDARY}
            >
              {t.common.howToPlay}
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
  const t = useText();
  return (
    <section
      aria-labelledby="skyscrapers"
      className="grid items-center gap-8 rounded-2xl border border-gray-200 p-6 sm:p-8 md:grid-cols-2 dark:border-slate-700"
    >
      <div>
        <p className="text-sm font-semibold text-seal-600 dark:text-seal-400">
          {t.home.firstGenre}
        </p>
        <h2 id="skyscrapers" className="mt-1 text-2xl font-bold tracking-tight">
          {t.genres.skyscrapers}
        </h2>
        <p className={`mt-3 text-pretty ${NOTE}`}>{t.home.skyscrapers}</p>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={onShowHowToPlay}
            className={`cursor-pointer ${LINK}`}
          >
            {t.common.howToPlay}
          </button>
          <a href="/skyscrapers" className={LINK}>
            {t.common.todaysPuzzles}
          </a>
          <a href="/skyscrapers/free" className={LINK}>
            {t.home.freePlay}
          </a>
        </p>
      </div>
      <figure>
        <SightLine className="mx-auto w-full max-w-xs" />
        <figcaption className={`mt-3 text-center text-sm ${NOTE}`}>
          {t.home.sightLineCaption}
        </figcaption>
      </figure>
    </section>
  );
}

/** What playing here is like. */
function Features() {
  const t = useText();
  const language = useLanguage();
  // The time only moves with daylight saving time, so a look every hour is
  // plenty.
  const now = useNow(3_600_000);
  const dayStart = formatDayStart(now, language);
  return (
    <section aria-labelledby="features">
      <h2 id="features" className="text-xl font-bold tracking-tight">
        {t.home.features}
      </h2>
      <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2">
        <Feature
          icon={<CalendarIcon className="size-6" />}
          title={t.home.daily}
        >
          {t.home.dailyText(dayStart)}
        </Feature>
        <Feature icon={<SolvedIcon className="size-6" />} title={t.home.logic}>
          {t.home.logicText}
        </Feature>
        <Feature
          icon={<BookmarkIcon className="size-6" />}
          title={t.home.records}
        >
          {t.home.recordsText}
        </Feature>
        <Feature
          icon={<StopwatchIcon className="size-6" />}
          title={t.home.compare}
          soon
        >
          {t.home.compareText}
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
  const t = useText();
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
              {t.home.comingSoon}
            </span>
          )}
        </h3>
        <p className={`mt-1 text-pretty ${NOTE}`}>{children}</p>
      </div>
    </li>
  );
}
