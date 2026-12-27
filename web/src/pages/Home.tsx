import { useState, type ReactNode } from "react";
import { formatDayStart } from "../daily";
import GuchopaHowToPlay from "../GuchopaHowToPlay";
import { useLanguage, useText } from "../i18n/language";
import GuchopaRow from "../home/GuchopaRow";
import GuchopaSign from "../home/GuchopaSign";
import SightLine from "../home/SightLine";
import SolvedBoards from "../home/SolvedBoards";
import TodayPuzzles from "../home/TodayPuzzles";
import ZebraLoopExample from "../home/ZebraLoopExample";
import {
  BookmarkIcon,
  CalendarIcon,
  SolvedIcon,
  StopwatchIcon,
} from "../icons";
import type { FreePlayGenre } from "../routes";
import SkyscrapersHowToPlay from "../SkyscrapersHowToPlay";
import { useDaily, useNow } from "../use-daily";
import ZebraLoopHowToPlay from "../ZebraLoopHowToPlay";

const PRIMARY =
  "inline-flex items-center justify-center rounded-lg bg-brand-700 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-400";
const SECONDARY =
  "inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-700";
const LINK =
  "font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:decoration-brand-700 dark:text-brand-300 dark:decoration-brand-600 dark:hover:decoration-brand-300";
const NOTE = "text-gray-600 dark:text-slate-400";

/**
 * The top page, at /: what the site is, today's puzzles, and what each genre
 * is about.
 */
export default function Home() {
  const t = useText();
  const today = useDaily(null);
  /** The genre whose rules are open. */
  const [rules, setRules] = useState<FreePlayGenre | null>(null);
  return (
    <main>
      <Hero date={today.status === "ok" ? today.daily.date : null} />
      <div className="mx-auto max-w-5xl space-y-16 px-5 pb-16 sm:space-y-20">
        <TodayPuzzles state={today} />
        <div id="genres" className="scroll-mt-6 space-y-6">
          <GenreCard
            id="skyscrapers"
            largest="8×8"
            rules={t.home.skyscrapers}
            picture={<SightLine className="w-full" />}
            caption={t.home.sightLineCaption}
            onShowHowToPlay={() => setRules("skyscrapers")}
          />
          <GenreCard
            id="zebra-loop"
            largest="10×10"
            rules={t.home.zebraLoop}
            picture={<ZebraLoopExample />}
            caption={t.home.zebraLoopCaption}
            onShowHowToPlay={() => setRules("zebra-loop")}
          />
          <GenreCard
            id="guchopa-2"
            largest="12×12"
            rules={t.home.guchopa2}
            picture={<GuchopaRow />}
            caption={t.home.guchopaRowCaption}
            onShowHowToPlay={() => setRules("guchopa-2")}
          />
          <GenreCard
            id="guchopa-3"
            daily={false}
            largest="9×9"
            rules={t.home.guchopa3}
            picture={<GuchopaSign />}
            caption={t.home.guchopaSignCaption}
            onShowHowToPlay={() => setRules("guchopa-3")}
          />
        </div>
        <Features />
      </div>
      {rules === "skyscrapers" && (
        <SkyscrapersHowToPlay onClose={() => setRules(null)} />
      )}
      {(rules === "guchopa-2" || rules === "guchopa-3") && (
        <GuchopaHowToPlay genre={rules} onClose={() => setRules(null)} />
      )}
      {rules === "zebra-loop" && (
        <ZebraLoopHowToPlay onClose={() => setRules(null)} />
      )}
    </main>
  );
}

/** What the site is, beside solved boards. `date` is today's, once it's known. */
function Hero({ date }: { date: string | null }) {
  const t = useText();
  return (
    // Graph paper behind the boards, fading out toward the edges.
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
            <a href="#today" className={PRIMARY}>
              {t.home.play}
            </a>
            <a href="#genres" className={SECONDARY}>
              {t.common.howToPlay}
            </a>
          </div>
        </div>
        <SolvedBoards
          date={date}
          className="mx-auto w-70 sm:w-80 md:w-72 lg:w-96"
        />
      </div>
    </div>
  );
}

/** A genre: its rules, with a picture that explains one, and where to play it. */
function GenreCard({
  id,
  daily = true,
  largest,
  rules,
  picture,
  caption,
  onShowHowToPlay,
}: {
  id: FreePlayGenre;
  /** Whether it has daily puzzles, and not only free play. */
  daily?: boolean;
  /** The size of free play's largest boards. */
  largest: string;
  rules: ReactNode;
  picture: ReactNode;
  caption: string;
  onShowHowToPlay: () => void;
}) {
  const t = useText();
  return (
    <section
      aria-labelledby={id}
      className="grid items-center gap-8 rounded-2xl border border-gray-200 p-6 sm:p-8 md:grid-cols-2 dark:border-slate-700"
    >
      <div>
        <p className="text-sm font-semibold text-seal-600 dark:text-seal-400">
          {daily ? t.home.everyDay : t.common.freePlay}
        </p>
        <h2 id={id} className="mt-1 text-2xl font-bold tracking-tight">
          {t.genres[id]}
        </h2>
        <p className={`mt-3 text-pretty ${NOTE}`}>{rules}</p>
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={onShowHowToPlay}
            className={`cursor-pointer ${LINK}`}
          >
            {t.common.howToPlay}
          </button>
          {daily && (
            <a href={`/${id}`} className={LINK}>
              {t.common.todaysPuzzles}
            </a>
          )}
          <a href={`/${id}/free`} className={LINK}>
            {t.home.freePlay(largest)}
          </a>
        </p>
      </div>
      <figure>
        <div className="mx-auto w-full max-w-xs">{picture}</div>
        <figcaption className={`mt-3 text-center text-sm ${NOTE}`}>
          {caption}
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
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
        {icon}
      </span>
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className={`mt-1 text-pretty ${NOTE}`}>{children}</p>
      </div>
    </li>
  );
}
