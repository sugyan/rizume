import type { ReactNode } from "react";
import { allGenres, allTiers, genreName, tierName } from "../daily";
import { useText } from "../i18n/language";
import { FlameIcon } from "../icons";
import { sumOf, type Records } from "../plays";

const NOTE = "text-gray-600 dark:text-slate-400";
const NONE = "text-gray-500 dark:text-slate-400";

/**
 * What a player's plays add up to: the puzzles solved and the streaks
 * (docs/design.md, 6.4), then the puzzles of each genre, by tier.
 */
export default function Summary({ records }: { records: Records }) {
  const t = useText();
  const { streak, longestStreak, totals } = records;
  const tiers = allTiers(totals);
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60">
      <dl className="grid grid-cols-3 pt-2.5 pb-2">
        <Figure name={t.records.solved}>
          {t.records.puzzles(<Large>{sumOf(totals)}</Large>)}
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
      <ul className="grid divide-y divide-gray-200 border-t border-gray-200 min-[350px]:grid-cols-3 min-[350px]:divide-x min-[350px]:divide-y-0 dark:divide-slate-700 dark:border-slate-700">
        {allGenres(totals).map((genre) => {
          const ofGenre = totals.filter((total) => total.genre === genre);
          const sum = sumOf(ofGenre);
          return (
            <li key={genre} className="px-2 pt-2.5 pb-3 min-[380px]:px-3">
              <div className="flex items-baseline justify-between min-[350px]:block">
                <h2 className="text-sm font-semibold">{genreName(genre, t)}</h2>
                <p
                  className={`text-xl font-bold tracking-tight ${sum === 0 ? NONE : ""}`}
                >
                  {sum}
                </p>
              </div>
              <dl
                className={`mt-1 text-[11px] tabular-nums min-[380px]:text-xs ${NOTE}`}
              >
                {tiers.map((tier) => (
                  <div key={tier} className="flex justify-between gap-1">
                    <dt>{tierName(tier, t)}</dt>
                    <dd>
                      {sumOf(ofGenre.filter((total) => total.tier === tier))}
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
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
