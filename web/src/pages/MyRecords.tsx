import { tierName } from "../daily";
import { useText } from "../i18n/language";
import {
  byDate,
  formatTime,
  HISTORY_LIMIT,
  playNotes,
  type MyPlays,
} from "../plays";
import { archivePath, dailyPath, dayPath } from "../routes";
import { useMyPlays } from "../use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/** The visitor's records, at /me: their streak and their latest plays. */
export default function MyRecords() {
  const t = useText();
  const state = useMyPlays();
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.records.heading}</h1>
      <p className={`mt-1 ${NOTE}`}>{t.records.kept}</p>
      {state.status === "loading" && (
        <p className="mt-6">{t.records.loading}</p>
      )}
      {state.status === "ok" && <Records myPlays={state.myPlays} />}
      {state.status === "error" && (
        <p className="mt-6">{t.records.error(state.message)}</p>
      )}
    </main>
  );
}

/** The streak, then the plays by date, newest first. */
function Records({ myPlays }: { myPlays: MyPlays }) {
  const t = useText();
  const days = byDate(myPlays.plays);
  const missed = (
    <p className={`mt-2 ${NOTE}`}>
      {t.records.missed(
        <a href={archivePath()} className={LINK}>
          {t.common.pastPuzzles}
        </a>,
      )}
    </p>
  );
  if (days.length === 0) {
    return (
      <>
        <p className="mt-6">
          {t.records.none}{" "}
          <a href="/skyscrapers" className={LINK}>
            {t.common.todaysPuzzles}
          </a>
        </p>
        {missed}
      </>
    );
  }
  return (
    <>
      <p className="mt-6">
        {myPlays.streak > 0 ? (
          <span className="font-semibold">{t.streak.long(myPlays.streak)}</span>
        ) : (
          t.records.noStreak(
            <a href="/skyscrapers" className={LINK}>
              {t.records.todaysPuzzles}
            </a>,
          )
        )}
      </p>
      {missed}
      <ul className="mt-6 space-y-6">
        {days.map(({ date, plays }) => (
          <li key={date}>
            <h2>
              <a href={dayPath(date)} className={`font-semibold ${LINK}`}>
                {date}
              </a>
            </h2>
            <ul className="mt-2 divide-y divide-gray-200 rounded-lg border border-gray-300 dark:divide-slate-700 dark:border-slate-600">
              {plays.map((play) => {
                const notes = playNotes(play, t);
                return (
                  <li key={play.id}>
                    <a
                      href={dailyPath(play.date, play.tier)}
                      className="flex items-baseline justify-between gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-slate-800"
                    >
                      <span>
                        {tierName(play.tier, t)}
                        {notes.length > 0 && (
                          <span className={`ml-2 ${NOTE}`}>
                            {notes.join(" · ")}
                          </span>
                        )}
                      </span>
                      <span className={`tabular-nums ${SOLVED}`}>
                        ✓ {formatTime(play.timeMs)}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
      {myPlays.plays.length >= HISTORY_LIMIT && (
        <p className={`mt-6 ${NOTE}`}>{t.records.latest(HISTORY_LIMIT)}</p>
      )}
    </>
  );
}
