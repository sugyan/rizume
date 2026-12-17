import { formatDate, tierName } from "../daily";
import {
  byDate,
  formatDays,
  formatTime,
  HISTORY_LIMIT,
  playNotes,
  type MyPlays,
} from "../plays";
import { dailyPath, dayPath } from "../routes";
import { useMyPlays } from "../use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/** The visitor's records, at /me: their streak and their latest plays. */
export default function MyRecords() {
  const state = useMyPlays();
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">Your records</h1>
      <p className={`mt-1 ${NOTE}`}>
        Kept for this browser, or for your Bluesky account once you log in.
      </p>
      {state.status === "loading" && (
        <p className="mt-6">Loading your records…</p>
      )}
      {state.status === "ok" && <Records myPlays={state.myPlays} />}
      {state.status === "error" && (
        <p className="mt-6">
          Couldn't load your records ({state.message}). Try reloading the page.
        </p>
      )}
    </main>
  );
}

/** The streak, then the plays by date, newest first. */
function Records({ myPlays }: { myPlays: MyPlays }) {
  const days = byDate(myPlays.plays);
  if (days.length === 0) {
    return (
      <p className="mt-6">
        You haven't solved a daily puzzle yet.{" "}
        <a href="/skyscrapers" className={LINK}>
          Today's puzzles
        </a>
      </p>
    );
  }
  return (
    <>
      <p className="mt-6">
        {myPlays.streak > 0 ? (
          <span className="font-semibold">
            Streak: {formatDays(myPlays.streak)}.
          </span>
        ) : (
          <>
            No streak right now. Solve one of{" "}
            <a href="/skyscrapers" className={LINK}>
              today's puzzles
            </a>{" "}
            to start one.
          </>
        )}
      </p>
      <ul className="mt-6 space-y-6">
        {days.map(({ date, plays }) => (
          <li key={date}>
            <h2>
              <a href={dayPath(date)} className={`font-semibold ${LINK}`}>
                {formatDate(date)}
              </a>
            </h2>
            <ul className="mt-2 divide-y divide-gray-200 rounded-lg border border-gray-300 dark:divide-slate-700 dark:border-slate-600">
              {plays.map((play) => {
                const notes = playNotes(play);
                return (
                  <li key={play.id}>
                    <a
                      href={dailyPath(play.date, play.tier)}
                      className="flex items-baseline justify-between gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-slate-800"
                    >
                      <span>
                        {tierName(play.tier)}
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
        <p className={`mt-6 ${NOTE}`}>
          These are your latest {HISTORY_LIMIT} puzzles.
        </p>
      )}
    </>
  );
}
