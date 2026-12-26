import { allTiers, genreName, tierName } from "../daily";
import { useText } from "../i18n/language";
import { PlayIcon } from "../icons";
import {
  byDay,
  formatTime,
  playNotes,
  playOf,
  type PlayDay,
  type PublicPlay,
} from "../plays";
import { dailyPath, dayPath, replayPath } from "../routes";

const LINE = "border-gray-200 dark:border-slate-700";

/**
 * A player's plays, a card for each day, newest first. With `replays`, each
 * play has a link to its replay beside the one to its puzzle.
 */
export default function PlayDays({
  plays,
  replays,
}: {
  plays: readonly PublicPlay[];
  replays: boolean;
}) {
  const tiers = allTiers(plays);
  return (
    <ul className="mt-3 space-y-3">
      {byDay(plays).map((day) => (
        <li
          key={day.date}
          className="overflow-hidden rounded-xl border border-gray-300 bg-white shadow-xs dark:border-slate-600 dark:bg-slate-800/60"
        >
          <Day day={day} tiers={tiers} replays={replays} />
        </li>
      ))}
    </ul>
  );
}

/**
 * A day's plays, with a row for each genre and a column for each tier, as on
 * the top page's stamp card. Only the genres that the player solved that day
 * have a row, and a puzzle they didn't solve leaves its place empty.
 */
function Day({
  day: { date, genres, plays },
  tiers,
  replays,
}: {
  day: PlayDay;
  tiers: readonly string[];
  replays: boolean;
}) {
  const t = useText();
  return (
    <table
      aria-labelledby={date}
      className="w-full table-fixed text-sm max-[380px]:text-[13px] max-[360px]:text-xs"
    >
      <thead>
        <tr className="bg-gray-50 dark:bg-slate-800">
          {/* A heading can't be in a <th>. */}
          <td className="w-[30%] py-1.5 pl-3 whitespace-nowrap max-[380px]:pl-2">
            <h3 id={date} className="font-semibold">
              {date}
            </h3>
          </td>
          {tiers.map((tier) => (
            <th
              key={tier}
              scope="col"
              className="text-xs font-semibold text-gray-600 max-[380px]:text-[11px] max-[360px]:text-[10px] dark:text-slate-300"
            >
              {tierName(tier, t)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {genres.map((genre) => (
          <tr key={genre} className={`border-t ${LINE}`}>
            <th scope="row" className="text-left font-medium">
              <a
                href={dayPath(genre, date)}
                className="block py-2.5 pl-3 hover:underline max-[380px]:pl-2"
              >
                {genreName(genre, t)}
              </a>
            </th>
            {tiers.map((tier) => {
              const play = playOf(plays, genre, tier);
              return (
                <td
                  key={tier}
                  className={`relative border-l has-[a:hover]:bg-gray-50 dark:has-[a:hover]:bg-slate-800 ${LINE}`}
                >
                  {play && <Play play={play} replays={replays} />}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * A play's time, which leads to its puzzle from anywhere in the cell, and what
 * else there is to say about it.
 */
function Play({ play, replays }: { play: PublicPlay; replays: boolean }) {
  const t = useText();
  const { genre, date, tier } = play;
  const notes = playNotes(play, t);
  return (
    <div className="flex min-h-10 flex-col items-center justify-center">
      <div className="flex min-h-8 flex-wrap items-center justify-center">
        <a
          href={dailyPath(genre, date, tier)}
          className="min-w-9 text-right text-[15px] tabular-nums after:absolute after:inset-0 max-[360px]:text-sm"
        >
          {formatTime(play.timeMs)}
        </a>
        {replays && (
          <a
            href={replayPath(play)}
            aria-label={t.titles.replay(
              t.titles.daily(genreName(genre, t), date, tierName(tier, t)),
            )}
            title={t.replays.heading}
            className="relative z-10 -mr-1.5 rounded-full p-2 text-brand-400 hover:bg-brand-100 hover:text-brand-700 dark:hover:bg-brand-900 dark:hover:text-brand-200"
          >
            <PlayIcon className="size-4" />
          </a>
        )}
      </div>
      {notes.length > 0 && (
        <ul className="-mt-1 pb-1.5 text-center text-[11px] leading-tight text-gray-500 dark:text-slate-400">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
