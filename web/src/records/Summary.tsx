import type { ReactNode } from "react";
import { allGenres, allTiers, genreName, tierName } from "../daily";
import { useText } from "../i18n/language";
import { FlameIcon } from "../icons";
import { solvedIn, sumOf, type Records } from "../plays";

const NOTE = "text-gray-600 dark:text-slate-400";
const LINE = "border-gray-200 dark:border-slate-700";

/**
 * What a player's plays add up to: the puzzles solved and the streaks
 * (docs/design.md, 6.4), then the puzzles of each genre, all of them, by tier
 * and in free play, in rows and columns like those of the days.
 */
export default function Summary({ records }: { records: Records }) {
  const t = useText();
  const { streak, longestStreak, totals, free } = records;
  const tiers = allTiers(totals);
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60">
      <dl className="grid grid-cols-3 pt-2.5 pb-2">
        <Figure name={t.records.solved}>
          {t.records.puzzles(<Large>{solvedIn(records)}</Large>)}
        </Figure>
        <Figure name={t.records.streak}>
          <FlameIcon
            className={`-mt-1.5 -ml-1 inline size-5 min-[360px]:size-6 ${streak > 0 ? "text-seal-500" : "text-gray-300 dark:text-slate-600"}`}
          />
          {t.records.days(streak, <Large>{streak}</Large>)}
        </Figure>
        <Figure name={t.records.longest}>
          {t.records.days(longestStreak, <Large>{longestStreak}</Large>)}
        </Figure>
      </dl>
      <table
        className={`w-full border-t text-sm tabular-nums max-[380px]:text-[13px] max-[360px]:text-xs ${LINE}`}
      >
        <thead>
          <tr className="bg-gray-50 dark:bg-slate-800">
            <td />
            <th scope="col">
              <span className="sr-only">{t.records.solved}</span>
            </th>
            {[...tiers.map((tier) => tierName(tier, t)), t.records.free].map(
              (name) => (
                <th
                  key={name}
                  scope="col"
                  className="w-[14%] px-0.5 py-1.5 text-[11px] font-semibold tracking-tight text-gray-600 max-[380px]:text-[10px] max-[360px]:text-[9px] dark:text-slate-300"
                >
                  {name}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {allGenres([...totals, ...free]).map((genre) => {
            const daily = totals.filter((total) => total.genre === genre);
            const counts = [
              ...tiers.map((tier) =>
                sumOf(daily.filter((total) => total.tier === tier)),
              ),
              sumOf(free.filter((total) => total.genre === genre)),
            ];
            return (
              <tr key={genre} className={`border-t ${LINE}`}>
                <th
                  scope="row"
                  className="py-2 pl-3 text-left font-medium max-[380px]:pl-2"
                >
                  {genreName(genre, t)}
                </th>
                <td className="px-1.5 text-right font-bold">
                  {counts.reduce((sum, count) => sum + count)}
                </td>
                {counts.map((count, i) => (
                  <td key={i} className={`border-l text-center ${LINE}`}>
                    {count}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function Figure({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="px-2 min-[380px]:px-3">
      <dt className={`text-xs ${NOTE}`}>{name}</dt>
      <dd className="mt-0.5 text-xs font-semibold whitespace-nowrap min-[360px]:text-sm">
        {children}
      </dd>
    </div>
  );
}

function Large({ children }: { children: number }) {
  return (
    <span className="mr-0.5 text-xl font-bold tracking-tight min-[360px]:text-2xl">
      {children}
    </span>
  );
}
