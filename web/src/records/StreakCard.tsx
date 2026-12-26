import { useText } from "../i18n/language";
import { FlameIcon } from "../icons";
import { SealMark } from "../Logo";
import type { Records } from "../plays";

const SMALL = "text-xs text-gray-600 dark:text-slate-400";
/** The size of a day's mark, and of the empty place for one. */
const ROUND = "relative mx-auto size-8 min-[360px]:size-9.5";
/** The line behind the marks, which ties days in a row together. */
const THREAD =
  "absolute top-3.5 h-1.5 bg-seal-200 min-[360px]:top-4 dark:bg-seal-800";

/**
 * A player's streak and the last seven days, with the site's mark on each day
 * that counts toward a streak (docs/design.md, 6.4). `mine` says that it is
 * the visitor's own, which then says what keeps it going.
 */
export default function StreakCard({
  records,
  mine,
}: {
  records: Records;
  mine: boolean;
}) {
  const t = useText();
  const { streak, longestStreak, week } = records;
  // Others have nothing to see before the first streak.
  if (!mine && longestStreak === 0) return null;
  const solvedToday = week.at(-1)?.solved ?? false;
  return (
    <section className="overflow-hidden rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3.5 shadow-xs dark:border-brand-700 dark:bg-brand-900/60">
      <div className="flex min-h-12 items-center gap-1.5">
        <FlameIcon
          className={`-my-1 -ml-2 size-14 shrink-0 ${streak > 0 ? "text-seal-500" : "text-gray-300 dark:text-slate-600"}`}
        />
        <h2 className="flex-1 font-bold">
          {streak === 0 && mine ? (
            t.streak.start
          ) : (
            <span className="text-lg leading-none">
              {streak > 0
                ? t.streak.current(streak, <Large>{streak}</Large>)
                : t.streak.past(longestStreak, <Large>{longestStreak}</Large>)}
            </span>
          )}
        </h2>
        {longestStreak > streak && (streak > 0 || mine) && (
          <p className={`text-right ${SMALL}`}>
            {t.streak.longest}{" "}
            <span className="block text-base font-semibold text-gray-900 dark:text-white">
              {t.streak.days(longestStreak)}
            </span>
          </p>
        )}
        {longestStreak === streak && streak > 1 && (
          <p className={SMALL}>{t.streak.longestYet}</p>
        )}
      </div>
      <Week records={records} mine={mine} />
      {mine && streak > 0 && (
        <p className="mt-3 text-sm text-gray-700 dark:text-slate-300">
          {solvedToday ? t.streak.keepTomorrow : t.streak.keepToday}
        </p>
      )}
    </section>
  );
}

function Large({ children }: { children: number }) {
  return <span className="mr-0.5 text-5xl tracking-tight">{children}</span>;
}

/** The last seven days, side by side. */
function Week({
  records: { streak, week },
  mine,
}: {
  records: Records;
  mine: boolean;
}) {
  const t = useText();
  // A streak of more days than the marks here began before them.
  const goesBack = streak > week.filter(({ solved }) => solved).length;
  return (
    <ol className="mt-3 grid grid-cols-7 text-center text-xs tabular-nums">
      {week.map(({ date, solved }, i) => {
        const today = i === week.length - 1;
        return (
          <li key={date} className="relative">
            {i === 0 && goesBack && (
              <span className={`${THREAD} right-1/2 w-full`} />
            )}
            {solved && week[i + 1]?.solved && (
              <span className={`${THREAD} left-1/2 w-full`} />
            )}
            <span className="sr-only">{t.streak.day(date, solved)}</span>
            {solved ? (
              <SealMark className={ROUND} />
            ) : (
              <EmptyDay today={today} mine={mine} />
            )}
            <span
              aria-hidden="true"
              className={`mt-1 block ${today ? "font-semibold" : "text-gray-600 dark:text-slate-400"}`}
            >
              {today ? t.streak.today : Number(date.slice(-2))}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * The place of a day without a mark. Today's can still get one, so it looks
 * like a place on the top page's stamp card, and leads the visitor there from
 * their own streak.
 */
function EmptyDay({ today, mine }: { today: boolean; mine: boolean }) {
  const t = useText();
  if (!today) {
    return (
      <span
        className={`${ROUND} block rounded-full border-[1.5px] border-gray-200 bg-white dark:border-slate-700 dark:bg-transparent`}
      />
    );
  }
  const place = `${ROUND} flex items-center justify-center rounded-full border-[1.5px] border-dashed border-brand-400 bg-white font-semibold text-brand-700 dark:border-brand-500 dark:bg-transparent dark:text-brand-300`;
  return mine ? (
    <a
      href="/#today"
      aria-label={t.home.play}
      className={`${place} hover:border-brand-700 hover:bg-brand-100 dark:hover:border-brand-300 dark:hover:bg-brand-900`}
    >
      {t.today.play}
    </a>
  ) : (
    <span className={place} />
  );
}
