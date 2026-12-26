import { useState } from "react";
import { useLanguage, useText } from "../i18n/language";
import { daysAfter, ticks } from "../stats";

const NOTE = "text-gray-600 dark:text-slate-400";
const LINE = "border-gray-200 dark:border-slate-700";

/** One kind of people in a chart. */
export interface Part {
  name: string;
  /** The class that colors its part of each bar. */
  color: string;
  /** How many of them there were on each day. */
  days: readonly number[];
}

/**
 * How many people came or played on each day, as a bar for each day with the
 * `lower` kind of people and the `upper` one on top of it. Pointing at a day
 * shows its numbers, which are in the table below as well.
 */
export default function PeopleChart({
  title,
  from,
  lower,
  upper,
}: {
  title: string;
  /** The date of the first day. */
  from: string;
  lower: Part;
  upper: Part;
}) {
  const t = useText();
  const language = useLanguage();
  const [pointed, setPointed] = useState<number | null>(null);
  const totals = lower.days.map((people, day) => people + upper.days[day]);
  const lines = ticks(Math.max(...totals));
  const top = lines[lines.length - 1];
  /** Where the middle of a day's bar is, from the left. */
  const middle = (day: number) => `${((day + 0.5) / totals.length) * 100}%`;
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
        <span className="font-semibold">{title}</span>
        <span className={`flex gap-4 text-xs ${NOTE}`}>
          <Key color={lower.color}>{lower.name}</Key>
          <Key color={upper.color}>{upper.name}</Key>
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
          {totals.map((total, day) => (
            <div
              key={day}
              className={`flex flex-1 items-end justify-center rounded-t px-px min-[380px]:px-0.5 ${pointed === day ? "bg-gray-100 dark:bg-slate-700/60" : ""}`}
              onPointerEnter={() => setPointed(day)}
            >
              <div
                className="flex w-full max-w-5 flex-col gap-0.5 *:first:rounded-t"
                style={{ height: `${(total / top) * 100}%` }}
              >
                {[upper, lower].map(
                  ({ name, color, days }) =>
                    days[day] > 0 && (
                      <div
                        key={name}
                        className={color}
                        style={{ flex: days[day] }}
                      />
                    ),
                )}
              </div>
            </div>
          ))}
        </div>
        {/* A week apart, up to today. */}
        {totals.map(
          (_, day) =>
            (totals.length - 1 - day) % 7 === 0 && (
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
              {t.admin.people(totals[pointed])}
            </p>
            <p className={`mt-0.5 flex gap-3 ${NOTE}`}>
              {[lower, upper].map(({ name, color, days }) => (
                <Key key={name} color={color}>
                  {name} {days[pointed]}
                </Key>
              ))}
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
              <th className="font-normal">{lower.name}</th>
              <th className="font-normal">{upper.name}</th>
            </tr>
          </thead>
          <tbody>
            {totals
              .map((total, day) => (
                <tr key={day} className={`border-b ${LINE}`}>
                  <th className="py-1 text-left font-normal">
                    {long.format(dateOf(day))}
                  </th>
                  <td>{total}</td>
                  <td>{lower.days[day]}</td>
                  <td>{upper.days[day]}</td>
                </tr>
              ))
              .reverse()}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/** A part's color and name. */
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
