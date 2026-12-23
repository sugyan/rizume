import { genreName, tierName } from "./daily";
import { useText } from "./i18n/language";
import { byDay, formatTime, playNotes, type PublicPlay } from "./plays";
import { dailyPath, dayPath } from "./routes";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const SOLVED = "text-green-700 dark:text-green-400";

/**
 * A player's plays by day and genre, newest first, each a link to its puzzle.
 * `mine` says that they are the visitor's own. Only those have the check mark,
 * which tells a visitor everywhere which puzzles they have solved.
 */
export default function PlayDays({
  plays,
  mine = false,
}: {
  plays: readonly PublicPlay[];
  mine?: boolean;
}) {
  const t = useText();
  return (
    <ul className="mt-6 space-y-6">
      {byDay(plays).map(({ date, genre, plays }) => (
        <li key={`${date}/${genre}`}>
          <h2>
            <a href={dayPath(genre, date)} className={`font-semibold ${LINK}`}>
              {date}
            </a>{" "}
            <span className={NOTE}>{genreName(genre, t)}</span>
          </h2>
          <ul className="mt-2 divide-y divide-gray-200 rounded-lg border border-gray-300 dark:divide-slate-700 dark:border-slate-600">
            {plays.map((play) => {
              const notes = playNotes(play, t);
              return (
                <li key={play.id}>
                  <a
                    href={dailyPath(genre, date, play.tier)}
                    className="flex items-baseline justify-between gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-slate-800"
                  >
                    <span>
                      {tierName(play.tier, t)}{" "}
                      {notes.length > 0 && (
                        <span className={`ml-1 ${NOTE}`}>
                          {notes.join(" · ")}
                        </span>
                      )}
                    </span>
                    <span className={`tabular-nums ${mine ? SOLVED : ""}`}>
                      {mine && "✓ "}
                      {formatTime(play.timeMs)}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}
