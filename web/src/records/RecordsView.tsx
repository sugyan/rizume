import type { ReactNode } from "react";
import { useText } from "../i18n/language";
import { RECORDS_DAYS, sumOf, type Records } from "../plays";
import PlayDays from "./PlayDays";
import Summary from "./Summary";

/**
 * The records of a player who has some, on `/me` and on the player's page:
 * what they add up to, and the latest plays by day, which a wide screen has
 * beside it. `children` come above the plays.
 */
export default function RecordsView({
  records,
  replays,
  children,
}: {
  records: Records;
  /** Whether the visitor can watch the plays' replays. */
  replays: boolean;
  children?: ReactNode;
}) {
  const t = useText();
  return (
    <div className="mt-6 gap-8 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start">
      <div className="lg:sticky lg:top-6">
        <Summary records={records} />
      </div>
      <section className="mt-8 lg:mt-0">
        <h2 className="text-lg font-bold">{t.records.byDay}</h2>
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
      </section>
    </div>
  );
}
