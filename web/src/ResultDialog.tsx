import { useEffect, useRef, type ReactNode } from "react";
import type { Finish, NextUp } from "./DailyPlay";
import { useText } from "./i18n/language";
import { formatTime } from "./plays";
import Stamp from "./Stamp";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * The result of a play completed on this visit, in a dialog over the page: its
 * time, the streak it keeps, a way to share it, everyone's times and what is
 * next. Closing it shows the finished board (docs/design.md, 6.3).
 */
export default function ResultDialog({
  date,
  finish: { timeMs, save },
  share,
  leaderboard,
  next,
  onRetry,
  onClose,
}: {
  /** The puzzle's date, for the stamp. */
  date: string;
  finish: Finish;
  /** The buttons that share it, once the play is saved. */
  share: ReactNode;
  /** Everyone's times, once the play is saved. */
  leaderboard: ReactNode;
  /** Null until the play is saved. */
  next: NextUp | null;
  onRetry: () => void;
  onClose: () => void;
}) {
  const t = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (dialog.current === null || dialog.current.open) return;
    dialog.current.showModal();
    // The dialog itself has the focus, and not its first button or link: a
    // player may still be pressing keys for the board.
    dialog.current.focus();
  }, []);
  const close = () => dialog.current?.close();

  let outcome;
  if (save.status === "saving") {
    outcome = t.daily.saving;
  } else if (save.status === "error") {
    outcome = (
      <span className="text-red-700 dark:text-red-400">
        {t.daily.notSaved(save.message)}
        {t.common.sentenceGap}
        {save.retry && (
          <button
            type="button"
            onClick={onRetry}
            className={`cursor-pointer ${LINK}`}
          >
            {t.daily.tryAgain}
          </button>
        )}
      </span>
    );
  } else if (save.status === "earlier") {
    outcome = t.daily.earlier(formatTime(save.play.timeMs));
  } else {
    outcome = save.play.official ? t.daily.streak(save.streak) : t.daily.late;
  }

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      onClose={onClose}
      onClick={(event) => {
        // Outside the dialog: inside it, a child is the target.
        if (event.target === event.currentTarget) close();
      }}
      aria-labelledby="result"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2.5rem)] max-w-sm overflow-y-auto overscroll-contain rounded-xl border border-gray-200 bg-white text-inherit shadow-xl outline-none backdrop:bg-white/40 backdrop:backdrop-blur-[6px] dark:border-slate-600 dark:bg-slate-800 dark:backdrop:bg-slate-900/40"
    >
      <div className="relative isolate px-5 pt-6 pb-4 text-center">
        {/* Behind the heading, whose time reaches the stamp when it is long.
            The heading isn't raised over it: it would cover the × too. */}
        <Stamp
          date={date}
          className="absolute top-3 left-3 -z-1 w-15 -rotate-8 animate-[stamp_380ms_160ms_both] text-seal-500 motion-reduce:animate-none min-[360px]:w-19 dark:text-seal-400"
        />
        <button
          type="button"
          onClick={close}
          aria-label={t.daily.close}
          className="absolute top-3 right-3 size-9 cursor-pointer rounded-full text-xl leading-none text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-700"
        >
          ×
        </button>
        <h2 id="result">
          <span className="block text-lg font-semibold text-green-700 dark:text-green-400">
            {t.daily.solvedTitle}
          </span>{" "}
          <span className="mt-1 block text-5xl font-bold tabular-nums">
            {formatTime(timeMs)}
          </span>
        </h2>
        <p role="status" className={`mt-2 ${NOTE}`}>
          {outcome}
        </p>
        {share}
      </div>
      {leaderboard && (
        <div className="border-t border-gray-200 px-2 dark:border-slate-600">
          {leaderboard}
        </div>
      )}
      {/* Stays in sight while the times above it scroll. */}
      <div className="sticky bottom-0 border-t border-gray-200 bg-white px-5 pt-4 pb-5 text-center dark:border-slate-600 dark:bg-slate-800">
        {next && (
          <p className="mb-3">
            {next.href === null ? (
              next.text
            ) : (
              <a
                href={next.href}
                className="inline-block rounded-lg bg-blue-600 px-8 py-2 text-lg font-semibold text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                {next.text}
              </a>
            )}
          </p>
        )}
        <button
          type="button"
          onClick={close}
          className={`cursor-pointer text-sm ${LINK}`}
        >
          {t.daily.seeBoard}
        </button>
      </div>
    </dialog>
  );
}
