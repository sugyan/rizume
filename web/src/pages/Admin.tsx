import { useEffect, useState, type ReactNode } from "react";
import PlayersChart from "../admin/PlayersChart";
import {
  allGenres,
  allTiers,
  formatDayStart,
  genreName,
  tierName,
} from "../daily";
import { useLanguage, useText } from "../i18n/language";
import { formatTime } from "../plays";
import { howOften, type PuzzleStats, type Span, type Stats } from "../stats";
import { pageTitle } from "../title";
import { useStats } from "../use-stats";
import NotFound from "./NotFound";

const NOTE = "text-gray-600 dark:text-slate-400";
const LINE = "border-gray-200 dark:border-slate-700";
const CARD =
  "rounded-2xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60";
/** A bar in a list. */
const BAR = "h-2.5 rounded-r bg-brand-600 dark:bg-brand-400";

/**
 * How the site is used, at /admin, for its owner (docs/design.md, 6.8).
 * Anyone else sees that there is no such page.
 */
export default function Admin() {
  const t = useText();
  const language = useLanguage();
  const state = useStats();
  const [now] = useState(() => Date.now());
  const missing = state.status === "ok" && state.stats === null;
  const title = missing ? t.notFound.heading : t.admin.heading;
  useEffect(() => {
    document.title = pageTitle(title);
  }, [title]);

  if (missing) return <NotFound />;
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10 lg:max-w-5xl">
      <meta name="robots" content="noindex" />
      <h1 className="text-3xl font-bold">{t.admin.heading}</h1>
      <p className={`mt-1 text-sm ${NOTE}`}>
        {t.admin.note(formatDayStart(now, language))}
      </p>
      {state.status === "loading" && <p className="mt-6">{t.admin.loading}</p>}
      {state.status === "error" && (
        <p className="mt-6">{t.admin.error(state.message)}</p>
      )}
      {state.status === "ok" && state.stats !== null && (
        <Numbers stats={state.stats} />
      )}
    </main>
  );
}

function Numbers({ stats: { from, players, puzzles } }: { stats: Stats }) {
  const t = useText();
  const { today, week, month } = players;
  return (
    <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
      <section
        className={`grid grid-cols-3 divide-x divide-gray-200 lg:col-span-2 dark:divide-slate-700 ${CARD}`}
      >
        <Tile name={t.admin.today} span={today}>
          <Fact name={t.admin.yesterday}>{today.before}</Fact>
        </Tile>
        <Tile name={t.admin.week} span={week}>
          <Fact name={t.admin.weekBefore}>{week.before}</Fact>
        </Tile>
        <Tile name={t.admin.month} span={month}>
          <Fact name={t.admin.loggedIn}>{players.loggedIn}</Fact>
        </Tile>
      </section>
      <section className={`px-4 py-4 sm:px-5 lg:col-span-2 ${CARD}`}>
        <PlayersChart from={from} days={players.days} />
      </section>
      <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
        <HowOften daysPlayed={players.daysPlayed} />
      </section>
      <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
        <Puzzles puzzles={puzzles} />
      </section>
    </div>
  );
}

/** The people of a span of days, and what else there is to say about it. */
function Tile({
  name,
  span: { players, plays, newPlayers },
  children,
}: {
  name: string;
  span: Span;
  children: ReactNode;
}) {
  const t = useText();
  const language = useLanguage();
  return (
    <div className="px-2.5 pt-3 pb-3.5 min-[380px]:px-4 sm:px-5">
      <h2 className={`text-sm ${NOTE}`}>{name}</h2>
      <p className="text-3xl font-bold tracking-tight">
        {players.toLocaleString(language)}
        <span className="ml-1 text-xs font-semibold tracking-normal min-[380px]:text-sm">
          {t.admin.peopleUnit(players)}
        </span>
      </p>
      <dl className={`mt-1.5 space-y-0.5 text-xs ${NOTE}`}>
        <Fact name={t.admin.solved}>{plays}</Fact>
        <Fact name={t.admin.first}>{newPlayers}</Fact>
        {children}
      </dl>
    </div>
  );
}

function Fact({ name, children }: { name: string; children: number | null }) {
  const language = useLanguage();
  return (
    <div className="flex justify-between gap-1 lg:justify-start lg:gap-2">
      <dt>{name}</dt>
      <dd className="font-semibold text-gray-900 tabular-nums dark:text-white">
        {children?.toLocaleString(language)}
      </dd>
    </div>
  );
}

/** On how many days people played, from those who came once to regulars. */
function HowOften({ daysPlayed }: { daysPlayed: readonly number[] }) {
  const t = useText();
  const rows = howOften(daysPlayed);
  const most = Math.max(1, ...rows.map((row) => row.players));
  return (
    <>
      <h2 className="font-semibold">{t.admin.howOften}</h2>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {rows.map(({ from, to, players }) => (
            <tr key={from}>
              <th className="w-0 py-1.5 pr-3 text-left font-normal whitespace-nowrap">
                {t.admin.days(from, to)}
              </th>
              <td className="flex items-center gap-2 py-1.5">
                {/* The longest bar leaves room for its number. */}
                <div
                  className={BAR}
                  style={{ width: `calc((100% - 5rem) * ${players / most})` }}
                />
                <span className="whitespace-nowrap tabular-nums">
                  {t.admin.people(players)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** How many people solved each genre's tiers, in what time and with what. */
function Puzzles({ puzzles }: { puzzles: readonly PuzzleStats[] }) {
  const t = useText();
  const most = Math.max(1, ...puzzles.map((puzzle) => puzzle.plays));
  return (
    <>
      <h2 className="font-semibold">{t.admin.byPuzzle}</h2>
      <table className="mt-2 w-full text-right text-sm tabular-nums">
        <thead className={`text-xs ${NOTE}`}>
          <tr className={`border-b ${LINE}`}>
            <td />
            <th colSpan={2} className="py-1 text-left font-normal">
              {t.admin.solves}
            </th>
            <th className="pl-3 font-normal">{t.admin.median}</th>
            <th className="pl-3 font-normal">{t.admin.helped}</th>
          </tr>
        </thead>
        {allGenres(puzzles).map((genre) => (
          <tbody key={genre} className={`border-b last:border-0 ${LINE}`}>
            <tr>
              <th
                colSpan={5}
                scope="rowgroup"
                className="pt-2 text-left font-semibold"
              >
                {genreName(genre, t)}
              </th>
            </tr>
            {allTiers(puzzles).map((tier) => {
              const puzzle = puzzles.find(
                (puzzle) => puzzle.genre === genre && puzzle.tier === tier,
              );
              const plays = puzzle?.plays ?? 0;
              return (
                <tr key={tier} className="last:*:pb-2">
                  <th className="py-0.5 pr-3 text-left font-normal whitespace-nowrap">
                    {tierName(tier, t)}
                  </th>
                  <td className="w-8 pr-2">{plays}</td>
                  <td className="w-1/5 min-[380px]:w-1/3">
                    <div
                      className={BAR}
                      style={{ width: `${(plays / most) * 100}%` }}
                    />
                  </td>
                  <td className="pl-3">
                    {puzzle === undefined || puzzle.medianMs === null
                      ? "–"
                      : formatTime(puzzle.medianMs)}
                  </td>
                  <td className="pl-3">
                    {puzzle === undefined
                      ? "–"
                      : `${Math.round((puzzle.helped / plays) * 100)}%`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </>
  );
}
