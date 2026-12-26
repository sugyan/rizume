import type { ReactNode } from "react";
import { useText } from "../i18n/language";
import { RECORDS_DAYS, sumOf, type Records } from "../plays";
import PlayDays from "./PlayDays";
import StreakCard from "./StreakCard";
import Totals from "./Totals";

/**
 * The records of a player who has some, on `/me` and on the player's page: the
 * streak, how many puzzles they have solved, and their latest plays by day,
 * which a wide screen has beside the others. `children` come above the plays.
 */
export default function RecordsView({
  records,
  mine = false,
  replays,
  children,
}: {
  records: Records;
  /** Whether they are the visitor's own. */
  mine?: boolean;
  /** Whether the visitor can watch the plays' replays. */
  replays: boolean;
  children?: ReactNode;
}) {
  const t = useText();
  return (
    <div className="mt-6 gap-8 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-4 lg:sticky lg:top-6">
        <StreakCard records={records} mine={mine} />
        <Totals totals={records.totals} />
      </div>
      <section className="mt-8 lg:mt-0">
        <h2 className="text-lg font-bold">{t.records.byDay}</h2>
        {children}
        <PlayDays plays={records.plays} replays={replays} />
        {records.plays.length < sumOf(records.totals) && (
          <p className="mt-4 text-sm text-gray-600 dark:text-slate-400">
            {t.records.latest(RECORDS_DAYS)}
          </p>
        )}
      </section>
    </div>
  );
}
