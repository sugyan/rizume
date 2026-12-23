import { useMemo } from "react";
import { useText } from "./i18n/language";
import { PauseIcon, PlayIcon, StepIcon } from "./icons";
import { formatTime } from "./plays";
import {
  momentAt,
  nextStop,
  previousStop,
  SPEEDS,
  type Moment,
  type Playback,
  type Speed,
} from "./replay/playback";
import type { ReplayClock } from "./use-replay";

const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const STEP =
  "flex size-10 cursor-pointer items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800 dark:disabled:hover:bg-transparent";

/**
 * What runs a replay: its time, a slider under a mark for each move, and
 * buttons to play it, to go from move to move, and to pick its speed.
 */
export default function ReplayControls({
  playback,
  clock: { at, playing, speed, ...clock },
}: {
  playback: Playback<unknown>;
  clock: ReplayClock;
}) {
  const t = useText();
  const { endsAt, moments, truncated } = playback;
  const moment = momentAt(playback, at);
  const over = at >= endsAt;
  /** Goes to a move, and stays there. */
  const stopAt = (time: number) => {
    clock.pause();
    clock.seek(time);
  };
  return (
    <div className="w-full max-w-md">
      <p className="flex items-baseline justify-between text-sm tabular-nums">
        <span>
          <span className="font-semibold">{formatTime(at)}</span>
          <span className="text-gray-500 dark:text-slate-400">
            {" "}
            / {formatTime(endsAt)}
          </span>
        </span>
        {/* What the player asked for, until their next move. */}
        {moment !== null && moment.kind !== "move" && (
          <span className="font-semibold text-amber-700 dark:text-amber-400">
            {t.replays[moment.kind]}
          </span>
        )}
      </p>
      <Marks moments={moments} endsAt={endsAt} />
      <input
        type="range"
        min={0}
        max={endsAt}
        step="any"
        value={at}
        onChange={(event) => clock.seek(event.target.valueAsNumber)}
        onPointerDown={clock.hold}
        aria-label={t.replays.position}
        aria-valuetext={t.replays.time(formatTime(at), formatTime(endsAt))}
        className="block h-6 w-full cursor-pointer accent-brand-600 dark:accent-brand-400"
      />
      <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <span />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stopAt(previousStop(playback, at))}
            disabled={at === 0}
            aria-label={t.replays.previous}
            className={STEP}
          >
            <StepIcon className="size-6 -scale-x-100" />
          </button>
          <button
            type="button"
            onClick={playing ? clock.pause : clock.play}
            aria-label={
              playing
                ? t.replays.pause
                : over
                  ? t.replays.playAgain
                  : t.replays.play
            }
            className="flex size-12 cursor-pointer items-center justify-center rounded-full bg-brand-700 text-white shadow-sm hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-600"
          >
            {playing ? (
              <PauseIcon className="size-6" />
            ) : (
              <PlayIcon className="size-6" />
            )}
          </button>
          <button
            type="button"
            onClick={() => stopAt(nextStop(playback, at))}
            disabled={over}
            aria-label={t.replays.next}
            className={STEP}
          >
            <StepIcon className="size-6" />
          </button>
        </div>
        <label className="justify-self-end text-sm">
          <span className="sr-only">{t.replays.speed}</span>
          <select
            value={speed}
            onChange={(event) =>
              clock.setSpeed(Number(event.target.value) as Speed)
            }
            className="cursor-pointer rounded-lg border border-gray-300 bg-white px-2 py-1.5 tabular-nums dark:border-slate-600 dark:bg-slate-800"
          >
            {SPEEDS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className={`mt-3 text-center ${NOTE}`}>
        {truncated ? t.replays.truncated : t.replays.waits}
      </p>
    </div>
  );
}

/** How wide the marks' drawing is, in its own units. */
const WIDTH = 1000;

/**
 * A mark for each move, where the slider's thumb is at its time, and a taller
 * one for each use of Check or Hint.
 */
function Marks({
  moments,
  endsAt,
}: {
  moments: readonly Moment[];
  endsAt: number;
}) {
  const [moves, help] = useMemo(() => {
    const path = (moments: readonly Moment[], height: number) =>
      moments
        .map(({ at }) => `M${((at / endsAt) * WIDTH).toFixed(1)} 10v-${height}`)
        .join("");
    return [
      path(
        moments.filter(({ kind }) => kind === "move"),
        6,
      ),
      path(
        moments.filter(({ kind }) => kind !== "move"),
        10,
      ),
    ];
  }, [moments, endsAt]);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 10`}
      preserveAspectRatio="none"
      aria-hidden="true"
      // Half of the thumb's width stays free at either end.
      className="mx-2 mt-2 block h-4 w-[calc(100%-1rem)] overflow-visible fill-none"
    >
      <path
        d={moves}
        vectorEffect="non-scaling-stroke"
        className="stroke-gray-500/60 stroke-1 dark:stroke-slate-400/60"
      />
      <path
        d={help}
        vectorEffect="non-scaling-stroke"
        className="stroke-amber-500 stroke-2"
      />
    </svg>
  );
}
