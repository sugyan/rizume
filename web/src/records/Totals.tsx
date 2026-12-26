import { allGenres, allTiers, genreName, tierName } from "../daily";
import { useText } from "../i18n/language";
import { sumOf, type Total } from "../plays";

const LINE = "border-gray-200 dark:border-slate-700";
const NONE = "text-gray-500 dark:text-slate-400";

/** How many puzzles a player has solved: all in all, by genre, and by tier. */
export default function Totals({ totals }: { totals: readonly Total[] }) {
  const t = useText();
  const tiers = allTiers(totals);
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60">
      <h2 className="flex items-baseline justify-between px-2 pt-2 pb-1.5 font-bold min-[380px]:px-3">
        {t.records.solved}{" "}
        <span>
          {t.records.total(
            <span className="mr-0.5 text-3xl tracking-tight">
              {sumOf(totals)}
            </span>,
          )}
        </span>
      </h2>
      <ul
        className={`grid divide-y divide-gray-200 border-t min-[350px]:grid-cols-3 min-[350px]:divide-x min-[350px]:divide-y-0 dark:divide-slate-700 ${LINE}`}
      >
        {allGenres(totals).map((genre) => {
          const ofGenre = totals.filter((total) => total.genre === genre);
          const sum = sumOf(ofGenre);
          return (
            <li key={genre} className="px-2 pt-2.5 pb-3 min-[380px]:px-3">
              <div className="flex items-baseline justify-between min-[350px]:block">
                <h3 className="text-sm font-semibold">{genreName(genre, t)}</h3>
                <p
                  className={`text-2xl font-bold tracking-tight ${sum === 0 ? NONE : ""}`}
                >
                  {sum}
                </p>
              </div>
              <dl className="mt-1 text-[11px] text-gray-600 tabular-nums min-[380px]:text-xs dark:text-slate-400">
                {tiers.map((tier) => (
                  <div key={tier} className="flex justify-between">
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
