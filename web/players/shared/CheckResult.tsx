import type { ReactNode } from "react";
import type { ControlsMessages } from "./messages";

interface CheckResultProps {
  messages: ControlsMessages;
  /** How many entries are wrong. */
  mistakes: number;
  /** Follows when there are mistakes: how to see them, or what to do about them. */
  more?: string;
}

/**
 * What Check found, for the line right under the buttons. The board marks the
 * entries that are wrong.
 */
export function CheckResult({ messages, mistakes, more }: CheckResultProps) {
  if (mistakes === 0) return <Good>{messages.checkNone}</Good>;
  return (
    <span className="text-gray-900 dark:text-slate-100">
      <strong>{messages.checkSome(mistakes)}</strong>
      {more && messages.sentenceGap + more}
    </span>
  );
}

/** Good news has a color and a mark of its own, so that it is seen as an answer. */
export function Good({ children }: { children: ReactNode }) {
  return (
    <strong className="text-green-700 dark:text-green-400">
      <CheckMark />
      {children}
    </strong>
  );
}

/** It stands in the line of the text after it, and is as large. */
function CheckMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mr-1 inline-block size-[1.15em] align-[-0.15em]"
      aria-hidden="true"
    >
      <path d="m4 13 5 5L20 6" />
    </svg>
  );
}
