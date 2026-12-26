import { useState } from "react";
import { useLanguage, useText } from "../i18n/language";
import { daysAfter, ticks, type DayPlayers } from "../stats";

const NOTE = "text-gray-600 dark:text-slate-400";
const LINE = "border-gray-200 dark:border-slate-700";
const RETURNING = "bg-brand-600 dark:bg-brand-400";
const NEW = "bg-seal-400";

/**
 * How many people solved a puzzle on each day, as a bar for each day: those
 * who had solved one before, and on top of them those who hadn't. Pointing at
 * a day shows its numbers, which are in the table below as well.
 */
export default function PlayersChart({
  from,
  days,
}: {
  /** The date of the first day. */
  from: string;
  days: readonly DayPlayers[];
}) {
  const t = useText();
  const language = useLanguage();
  const [pointed, setPointed] = useState<number | null>(null);
  const lines = ticks(Math.max(...days.map((day) => day.players)));
  const top = lines[lines.length - 1];
  /** Where the middle of a day's bar is, from the left. */
  const middle = (day: number) => `${((day + 0.5) / days.length) * 100}%`;
  const short = new Intl.DateTimeFormat(language, {
    month: "numeric",
    day: "numeric",
    timeZone: "UTC",
  });
  const long = new Intl.DateTimeFormat(language, {
    month: "short",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  });
  const dateOf = (day: number) => Date.parse(daysAfter(from, day));

  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-semibold">{t.admin.byDay}</span>
        <span className={`flex gap-4 text-xs ${NOTE}`}>
          <Key color={RETURNING}>{t.admin.returning}</Key>
          <Key color={NEW}>{t.admin.newPlayers}</Key>
        </span>
      </figcaption>
      <div aria-hidden="true" className="relative mt-5 mb-6 ml-7 h-44">
        {lines.map((line) => (
          <div
            key={line}
            className={`absolute inset-x-0 border-t ${line === 0 ? "border-gray-400 dark:border-slate-500" : LINE}`}
            style={{ bottom: `${(line / top) * 100}%` }}
          >
            <span
              className={`absolute right-full mr-2 -translate-y-1/2 text-xs tabular-nums ${NOTE}`}
            >
              {line}
            </span>
          </div>
        ))}
        <div
          className="absolute inset-0 flex"
          onPointerLeave={() => setPointed(null)}
        >
          {days.map(({ players, newPlayers }, day) => (
            <div
              key={day}
              className={`flex flex-1 items-end justify-center rounded-t px-px min-[380px]:px-0.5 ${pointed === day ? "bg-gray-100 dark:bg-slate-700/60" : ""}`}
              onPointerEnter={() => setPointed(day)}
            >
              <div
                className="flex w-full max-w-5 flex-col gap-0.5"
                style={{ height: `${(players / top) * 100}%` }}
              >
                {newPlayers > 0 && (
                  <div
                    className={`rounded-t ${NEW}`}
                    style={{ flex: newPlayers }}
                  />
                )}
                {players > newPlayers && (
                  <div
                    className={`${newPlayers === 0 ? "rounded-t" : ""} ${RETURNING}`}
                    style={{ flex: players - newPlayers }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        {/* A week apart, up to today. */}
        {days.map(
          (_, day) =>
            (days.length - 1 - day) % 7 === 0 && (
              <span
                key={day}
                className={`absolute top-full mt-1.5 -translate-x-1/2 text-xs tabular-nums ${NOTE}`}
                style={{ left: middle(day) }}
              >
                {short.format(dateOf(day))}
              </span>
            ),
        )}
        {pointed !== null && (
          <div
            // Moves within its own width, so that it stays inside the chart.
            className="pointer-events-none absolute bottom-full mb-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs whitespace-nowrap shadow-md dark:border-slate-600 dark:bg-slate-800"
            style={{
              left: middle(pointed),
              transform: `translateX(-${middle(pointed)})`,
            }}
          >
            <p className={NOTE}>{long.format(dateOf(pointed))}</p>
            <p className="mt-0.5 text-base font-semibold">
              {t.admin.people(days[pointed].players)}
            </p>
            <p className={`mt-0.5 flex gap-3 ${NOTE}`}>
              <Key color={RETURNING}>
                {t.admin.returning}{" "}
                {days[pointed].players - days[pointed].newPlayers}
              </Key>
              <Key color={NEW}>
                {t.admin.newPlayers} {days[pointed].newPlayers}
              </Key>
            </p>
          </div>
        )}
      </div>
      <details className="text-sm">
        <summary className={`cursor-pointer ${NOTE}`}>{t.admin.table}</summary>
        <table className="mt-2 w-full text-right tabular-nums">
          <thead className={`text-xs ${NOTE}`}>
            <tr className={`border-b ${LINE}`}>
              <th className="py-1 text-left font-normal">{t.admin.day}</th>
              <th className="font-normal">{t.admin.everyone}</th>
              <th className="font-normal">{t.admin.returning}</th>
              <th className="font-normal">{t.admin.newPlayers}</th>
            </tr>
          </thead>
          <tbody>
            {days
              .map(({ players, newPlayers }, day) => (
                <tr key={day} className={`border-b ${LINE}`}>
                  <th className="py-1 text-left font-normal">
                    {long.format(dateOf(day))}
                  </th>
                  <td>{players}</td>
                  <td>{players - newPlayers}</td>
                  <td>{newPlayers}</td>
                </tr>
              ))
              .reverse()}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** A series' color and name. */
function Key({
  color,
  children,
}: {
  color: string;
  children: React.ReactNode;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-2.5 rounded-xs ${color}`} />
      <span>{children}</span>
    </span>
  );
}
