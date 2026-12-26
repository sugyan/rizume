import { useEffect, useState, type ReactNode } from "react";
import PeopleChart from "../admin/PeopleChart";
import {
  allGenres,
  allTiers,
  formatDayStart,
  genreName,
  tierName,
} from "../daily";
import { useLanguage, useText } from "../i18n/language";
import { formatTime } from "../plays";
import {
  howOften,
  SITES_LIMIT,
  type PuzzleStarts,
  type PuzzleStats,
  type SiteVisitors,
  type Span,
  type Stats,
} from "../stats";
import { pageTitle } from "../title";
import { useStats } from "../use-stats";
import NotFound from "./NotFound";

const NOTE = "text-gray-600 dark:text-slate-400";
const LINE = "border-gray-200 dark:border-slate-700";
const CARD =
  "rounded-2xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60";
/** The color of the people a list or a chart is about. */
const MAIN = "bg-brand-600 dark:bg-brand-400";
/** A bar in a list. */
const BAR = `h-2.5 rounded-r ${MAIN}`;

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

function Numbers({ stats }: { stats: Stats }) {
  const t = useText();
  const language = useLanguage();
  const { from, players, visitors, starters, visitsSince } = stats;
  const { today, week, month } = players;
  /** Before the first visit, nobody was counted. */
  const counted = (people: number) => (visitsSince === null ? null : people);
  const last = players.days.length - 1;
  return (
    <>
      {visitsSince !== null && visitsSince > from && (
        <p className={`text-sm ${NOTE}`}>
          {t.admin.since(
            new Intl.DateTimeFormat(language, {
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            }).format(Date.parse(visitsSince)),
          )}
        </p>
      )}
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
        <section
          className={`grid grid-cols-3 divide-x divide-gray-200 lg:col-span-2 dark:divide-slate-700 ${CARD}`}
        >
          <Tile
            name={t.admin.today}
            span={today}
            visitors={counted(visitors.days[last])}
            starters={counted(starters.days[last])}
          >
            <Fact name={t.admin.yesterday}>{today.before}</Fact>
          </Tile>
          <Tile
            name={t.admin.week}
            span={week}
            visitors={counted(visitors.week)}
            starters={counted(starters.week)}
          >
            <Fact name={t.admin.weekBefore}>{week.before}</Fact>
          </Tile>
          <Tile
            name={t.admin.month}
            span={month}
            visitors={counted(visitors.month)}
            starters={counted(starters.month)}
          >
            <Fact name={t.admin.loggedIn}>{players.loggedIn}</Fact>
          </Tile>
        </section>
        <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
          <PeopleChart
            title={t.admin.solversByDay}
            from={from}
            lower={{
              name: t.admin.returning,
              color: MAIN,
              days: players.days.map((day) => day.players - day.newPlayers),
            }}
            upper={{
              name: t.admin.newPlayers,
              color: "bg-seal-400",
              days: players.days.map((day) => day.newPlayers),
            }}
          />
        </section>
        <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
          <PeopleChart
            title={t.admin.visitorsByDay}
            from={from}
            lower={{ name: t.admin.started, color: MAIN, days: starters.days }}
            upper={{
              name: t.admin.notStarted,
              color: "bg-gray-400 dark:bg-slate-600",
              // A page left open overnight can start a puzzle without a visit.
              days: visitors.days.map((people, day) =>
                Math.max(0, people - starters.days[day]),
              ),
            }}
          />
        </section>
        <div className="grid gap-4">
          <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
            <HowOften daysPlayed={players.daysPlayed} />
          </section>
          <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
            <Sites sites={stats.sites} />
          </section>
        </div>
        <section className={`px-4 py-4 sm:px-5 ${CARD}`}>
          <Puzzles puzzles={stats.puzzles} starts={stats.starts} />
        </section>
      </div>
    </>
  );
}

/** The people of a span of days, and what else there is to say about it. */
function Tile({
  name,
  span: { players, plays, newPlayers },
  visitors,
  starters,
  children,
}: {
  name: string;
  span: Span;
  /** How many people opened the site, if anybody counted. */
  visitors: number | null;
  /** How many of them started a puzzle. */
  starters: number | null;
  children: ReactNode;
}) {
  const t = useText();
  const language = useLanguage();
  return (
    <div className="px-2.5 pt-3 pb-3.5 min-[380px]:px-3 sm:px-5">
      <h2 className={`text-sm ${NOTE}`}>{name}</h2>
      <p className="text-3xl font-bold tracking-tight">
        {players.toLocaleString(language)}
        <span className="ml-1 text-xs font-semibold tracking-normal min-[380px]:text-sm">
          {t.admin.peopleUnit(players)}
        </span>
      </p>
      <dl className={`mt-1.5 space-y-0.5 text-xs ${NOTE}`}>
        <Fact name={t.admin.first}>{newPlayers}</Fact>
        {children}
      </dl>
      <dl className={`mt-2 space-y-0.5 border-t pt-2 text-xs ${LINE} ${NOTE}`}>
        <Fact name={t.admin.visitors}>{visitors}</Fact>
        <Fact name={t.admin.starters}>{starters}</Fact>
        <Fact name={t.admin.solved}>{plays}</Fact>
      </dl>
    </div>
  );
}

function Fact({ name, children }: { name: string; children: number | null }) {
  const language = useLanguage();
  return (
    <div className="flex justify-between gap-1 lg:justify-start lg:gap-2">
      <dt className="whitespace-nowrap">{name}</dt>
      <dd className="font-semibold text-gray-900 tabular-nums dark:text-white">
        {children?.toLocaleString(language) ?? "–"}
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

/** The sites that visitors came from, and how many of them played. */
function Sites({ sites }: { sites: readonly SiteVisitors[] }) {
  const t = useText();
  const most = Math.max(1, ...sites.map((site) => site.visitors));
  return (
    <>
      <h2 className="font-semibold">{t.admin.sites}</h2>
      {sites.length === 0 ? (
        <p className={`mt-2 text-sm ${NOTE}`}>{t.admin.noVisitors}</p>
      ) : (
        <table className="mt-2 w-full text-right text-sm tabular-nums">
          <thead className={`text-xs ${NOTE}`}>
            <tr className={`border-b ${LINE}`}>
              <td />
              <th colSpan={2} className="py-1 text-left font-normal">
                {t.admin.visitors}
              </th>
              <th className="pl-3 font-normal whitespace-nowrap">
                {t.admin.solvers}
              </th>
            </tr>
          </thead>
          <tbody>
            {sites.map(({ site, visitors, players }) => (
              <tr key={site} className="first:*:pt-2">
                <th className="py-1 pr-3 text-left font-normal wrap-anywhere">
                  {site ?? t.admin.noSite}
                </th>
                <td className="w-8 pr-2">{visitors}</td>
                <td className="w-1/6 sm:w-1/3">
                  <div
                    className={BAR}
                    style={{ width: `${(visitors / most) * 100}%` }}
                  />
                </td>
                <td className="pl-3">{players}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {sites.length === SITES_LIMIT && (
        <p className={`mt-2 text-xs ${NOTE}`}>
          {t.admin.sitesLimit(SITES_LIMIT)}
        </p>
      )}
    </>
  );
}

/** The puzzles of each genre and tier: how many, in what time and with what. */
function Puzzles({
  puzzles,
  starts,
}: {
  puzzles: readonly PuzzleStats[];
  starts: readonly PuzzleStarts[];
}) {
  const t = useText();
  const most = Math.max(1, ...puzzles.map((puzzle) => puzzle.plays));
  const percent = (part: number, whole: number) =>
    `${Math.round((part / whole) * 100)}%`;
  return (
    <>
      <h2 className="font-semibold">{t.admin.byPuzzle}</h2>
      <table className="mt-2 w-full text-right text-sm tabular-nums">
        <thead className={`text-xs [word-break:auto-phrase] ${NOTE}`}>
          <tr className={`border-b ${LINE}`}>
            <td />
            <th className="py-1 font-normal">{t.admin.solves}</th>
            <td className="max-sm:hidden" />
            <th className="pl-3 font-normal whitespace-nowrap">
              {t.admin.finished}
            </th>
            <th className="pl-3 font-normal">{t.admin.median}</th>
            <th className="pl-3 font-normal">{t.admin.helped}</th>
          </tr>
        </thead>
        {allGenres([...puzzles, ...starts]).map((genre) => (
          <tbody key={genre} className={`border-b last:border-0 ${LINE}`}>
            <tr>
              <th
                colSpan={6}
                scope="rowgroup"
                className="pt-2 text-left font-semibold"
              >
                {genreName(genre, t)}
              </th>
            </tr>
            {allTiers([...puzzles, ...starts]).map((tier) => {
              const isRow = (item: { genre: string; tier: string }) =>
                item.genre === genre && item.tier === tier;
              const puzzle = puzzles.find(isRow);
              const started = starts.find(isRow);
              const plays = puzzle?.plays ?? 0;
              return (
                <tr key={tier} className="last:*:pb-2">
                  <th className="py-0.5 pr-3 text-left font-normal whitespace-nowrap">
                    {tierName(tier, t)}
                  </th>
                  <td className="w-8">{plays}</td>
                  <td className="w-1/4 pl-2 max-sm:hidden">
                    <div
                      className={BAR}
                      style={{ width: `${(plays / most) * 100}%` }}
                    />
                  </td>
                  <td className="pl-3">
                    {started ? percent(started.solved, started.starts) : "–"}
                  </td>
                  <td className="pl-3">
                    {puzzle === undefined || puzzle.medianMs === null
                      ? "–"
                      : formatTime(puzzle.medianMs)}
                  </td>
                  <td className="pl-3">
                    {puzzle ? percent(puzzle.helped, puzzle.plays) : "–"}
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
