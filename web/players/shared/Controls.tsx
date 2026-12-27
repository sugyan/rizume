import { useId, type ReactNode } from "react";
import type { ControlsMessages } from "./messages";
import { ignoreHeldKey } from "./press";
import { tapHandlers } from "./tap";

/** Check or Hint, as a player offers it. */
export interface HelpButton {
  onPress: () => void;
  /** How many times it was used in this play. */
  used: number;
  /** Whether there is nothing for it to say now, as on a solved board. */
  disabled?: boolean;
  /** Whether the answer to the last press is still to come. */
  busy?: boolean;
}

interface ControlsProps {
  messages: ControlsMessages;
  canUndo: boolean;
  onUndo: () => void;
  canRedo: boolean;
  onRedo: () => void;
  canReset: boolean;
  onReset: () => void;
  /** `false` leaves the button out, as the page may ask for (`assist`). */
  check: HelpButton | false;
  hint: HelpButton | false;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block size-5"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const undoIcon = (
  <Icon>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Icon>
);
const redoIcon = (
  <Icon>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </Icon>
);
const resetIcon = (
  <Icon>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </Icon>
);
const checkIcon = (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </Icon>
);
const hintIcon = (
  <Icon>
    <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
    <path d="M9 18h6" />
    <path d="M10 22h4" />
  </Icon>
);

/** The height and the shape of these buttons, for one that stands beside them. */
export const controlButton =
  "flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border text-xs whitespace-nowrap cursor-pointer touch-manipulation select-none";

const barButton = `${controlButton} min-w-12 px-px`;

/** Between two buttons of a line: a little less where every pixel is needed. */
const space = "gap-x-1 min-[22rem]:gap-x-1.5";

/**
 * Buttons that stay together. Each is as wide as its column may get, or gives way
 * down to its label where the bar has less room than that.
 */
const buttonGroup = `grid max-w-max grow basis-[min-content] grid-flow-col ${space}`;

/** What an icon does while its button is at work: nothing if that is quick. */
export const busyIcon =
  "motion-safe:animate-[pulse_1s_0.2s_ease-in-out_infinite] motion-reduce:opacity-40";

const plainColors =
  "border-gray-400 bg-white text-gray-700 not-aria-disabled:hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:not-aria-disabled:hover:bg-slate-700";
const helpColors =
  "border-amber-500 bg-amber-50 font-semibold text-amber-900 not-aria-disabled:hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/30 dark:text-amber-100 dark:not-aria-disabled:hover:bg-amber-900/50";

/** The handlers for the presses of a button: `count` of them in a row. */
const pressHandlers = (onPress: (count: number) => void) =>
  tapHandlers(
    (event) => event.currentTarget,
    (_button, count) => onPress(count),
  );

/**
 * A button of the bar. One that is disabled only says so and takes no press. It
 * keeps the focus, which the keys of a player need, when its own press was the
 * last one possible.
 */
function Button({
  label,
  icon,
  onPress,
  disabled,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      className={`${barButton} aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${plainColors}`}
      aria-disabled={disabled || undefined}
      {...pressHandlers(() => {
        if (!disabled) onPress();
      })}
    >
      {icon}
      {label}
    </button>
  );
}

/**
 * Check or Hint, with how many times it was used in this play.
 *
 * The count sits beside the button rather than in it, so that the name of the
 * button stays the same however often it is pressed; screen readers hear the
 * count as its description. It keeps to the width of the button, which can stand
 * at the edge of the page.
 *
 * A double click, a double tap and a key that is held down are one press. A third
 * click or tap in a row is the next one.
 */
function CountedButton({
  label,
  icon,
  messages,
  button: { onPress, used, disabled = false, busy = false },
}: {
  label: string;
  icon: ReactNode;
  messages: ControlsMessages;
  button: HelpButton;
}) {
  const usedId = useId();
  return (
    <div className="relative">
      <button
        type="button"
        className={`${barButton} w-full aria-disabled:not-aria-busy:cursor-not-allowed aria-disabled:not-aria-busy:opacity-50 aria-busy:cursor-progress ${helpColors}`}
        onKeyDown={ignoreHeldKey}
        aria-disabled={disabled || busy || undefined}
        aria-busy={busy || undefined}
        aria-describedby={used > 0 ? usedId : undefined}
        {...pressHandlers((count) => {
          if (!disabled && !busy && count !== 2) onPress();
        })}
      >
        <span className={busy ? busyIcon : undefined}>{icon}</span>
        {label}
      </button>
      {used > 0 && (
        <>
          <span
            className="pointer-events-none absolute -top-2 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-700 px-1 text-[11px] font-bold text-white tabular-nums dark:bg-amber-500 dark:text-slate-900"
            aria-hidden="true"
          >
            {used}
          </span>
          <span id={usedId} className="sr-only">
            {messages.used(used)}
          </span>
        </>
      )}
    </div>
  );
}

/**
 * The controls that every player has, whatever its puzzle, in one bar: Undo,
 * Redo and Reset on the left, which only change the board, and Check and Hint on
 * the right, which tell something about the solution. A page may count those
 * against a play (`onAction` reports each check, `onHintRequest` each hint), so
 * they look different from the rest and show how many times they were used.
 *
 * All five stand in one line on a phone, down to a window of 320 px. Where the
 * bar has less room than their labels need, as in a narrow column beside a board,
 * Check and Hint go below the others.
 */
export function Controls({
  messages,
  canUndo,
  onUndo,
  canRedo,
  onRedo,
  canReset,
  onReset,
  check,
  hint,
}: ControlsProps) {
  return (
    <div
      role="group"
      aria-label={messages.controlsLabel}
      className={`mx-auto flex w-full max-w-md min-w-0 flex-wrap justify-between gap-y-2 ${space}`}
    >
      <div className={`${buttonGroup} auto-cols-[minmax(max-content,3.5rem)]`}>
        <Button
          label={messages.undo}
          icon={undoIcon}
          onPress={onUndo}
          disabled={!canUndo}
        />
        <Button
          label={messages.redo}
          icon={redoIcon}
          onPress={onRedo}
          disabled={!canRedo}
        />
        <Button
          label={messages.reset}
          icon={resetIcon}
          onPress={onReset}
          disabled={!canReset}
        />
      </div>
      {(check || hint) && (
        <div
          className={`${buttonGroup} auto-cols-[minmax(max-content,4.5rem)]`}
        >
          {check && (
            <CountedButton
              label={messages.check}
              icon={checkIcon}
              messages={messages}
              button={check}
            />
          )}
          {hint && (
            <CountedButton
              label={messages.hint}
              icon={hintIcon}
              messages={messages}
              button={hint}
            />
          )}
        </div>
      )}
    </div>
  );
}
