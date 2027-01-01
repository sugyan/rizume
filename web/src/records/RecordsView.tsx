import { useSyncExternalStore, type ReactNode } from "react";
import { useText } from "../i18n/language";
import { RECORDS_DAYS, sumOf, type Records } from "../plays";
import PlayDays from "./PlayDays";
import SolvedPuzzles from "./SolvedPuzzles";
import Summary from "./Summary";

/**
 * The records of a player who has some, on `/me` and on the player's page:
 * what they add up to, and the latest plays by day, which a wide screen has
 * beside it. `children` come above the plays. The visitor's own records have the
 * puzzles that they solved in free play as well, in the place of the days.
 */
export default function RecordsView({
  records,
  own = false,
  replays,
  children,
}: {
  records: Records;
  /** Whether they are the visitor's own. */
  own?: boolean;
  /** Whether the visitor can watch the plays' replays. */
  replays: boolean;
  children?: ReactNode;
}) {
  const t = useText();
  const hash = useHash();
  const hasFree = own && sumOf(records.free) > 0;
  const showsFree =
    hasFree && (hash === FREE || (hash !== DAYS && records.plays.length === 0));
  return (
    <div className="mt-6 gap-8 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="lg:sticky lg:top-6">
        <Summary records={records} />
      </div>
      <section className="mt-8 lg:mt-0">
        {hasFree && <Views showsFree={showsFree} />}
        <h2 className={hasFree ? "sr-only" : "text-lg font-bold"}>
          {showsFree ? t.common.freePlay : t.records.byDay}
        </h2>
        {showsFree ? (
          <SolvedPuzzles />
        ) : (
          <>
            {records.plays.length === 0 && (
              <p className="mt-2">{t.records.noneDaily}</p>
            )}
            {children}
            <PlayDays plays={records.plays} replays={replays} />
            {records.plays.length < sumOf(records.totals) && (
              <p className="mt-4 text-sm text-gray-600 dark:text-slate-400">
                {t.records.latest(RECORDS_DAYS)}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}

/** The address of each view, which the page has after a visit to a puzzle too. */
const DAYS = "#days";
const FREE = "#free";

/** Links between the days and free play, which look like a switch. */
function Views({ showsFree }: { showsFree: boolean }) {
  const t = useText();
  const views = [
    { href: DAYS, name: t.records.byDay, shown: !showsFree },
    { href: FREE, name: t.common.freePlay, shown: showsFree },
  ];
  return (
    <nav
      aria-label={t.common.records}
      className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1 text-center text-sm font-medium dark:bg-slate-800"
    >
      {views.map(({ href, name, shown }) => (
        <a
          key={href}
          href={href}
          aria-current={shown || undefined}
          className="rounded-md px-3 py-1.5 text-gray-600 hover:text-gray-900 aria-[current=true]:bg-white aria-[current=true]:text-gray-900 aria-[current=true]:shadow-sm dark:text-slate-400 dark:hover:text-white dark:aria-[current=true]:bg-slate-600 dark:aria-[current=true]:text-white"
        >
          {name}
        </a>
      ))}
    </nav>
  );
}

/** The hash in the page's address, such as `#free`. */
function useHash(): string {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("hashchange", onChange);
      return () => window.removeEventListener("hashchange", onChange);
    },
    () => window.location.hash,
  );
}
