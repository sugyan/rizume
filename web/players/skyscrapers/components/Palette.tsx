import { useId, type ReactNode } from "react";
import { PressButton } from "../../shared/PressButton";
import { pressHandlers } from "../../shared/tap";
import { useMessages } from "../messages/context";
import { entryRefusal } from "../state/refusal";
import type { GameState } from "../state/types";
import { shownBoard } from "../utils/candidates";
import { HIGHLIGHT_FILL, HIGHLIGHT_INK } from "../utils/highlight";

interface PaletteProps {
  /** The game, whose selected cell the buttons are about. */
  state: GameState;
  /** The number that the board highlights. */
  highlight: number | null;
  onHighlight: (value: number) => void;
  /** These three are called as well when the press can do nothing (`entryRefusal`). */
  onNumber: (value: number) => void;
  onNote: (value: number) => void;
  onErase: () => void;
  onAutoCandidatesChange: (on: boolean) => void;
}

const keyBase =
  "flex w-full cursor-pointer touch-manipulation items-center justify-center rounded-lg border text-gray-900 select-none aria-disabled:cursor-default aria-disabled:not-aria-pressed:opacity-35 dark:text-slate-100";
const plain =
  "border-gray-400 bg-white not-aria-disabled:hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:not-aria-disabled:hover:bg-slate-700";
/** The number in the selected cell has the ring of that cell. */
const entered =
  "border-selected-ring bg-gray-200 inset-ring inset-ring-selected-ring dark:border-selected-ring-dark dark:bg-slate-600 dark:inset-ring-selected-ring-dark";
const noted =
  "border-gray-500 bg-gray-200 font-semibold dark:border-slate-400 dark:bg-slate-600";
const unnoted =
  "border-gray-300 bg-white text-gray-500 hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-700";

const pillBase =
  "flex h-7 w-full cursor-pointer touch-manipulation items-center justify-center rounded-full border select-none";
const unlit =
  "border-highlight/35 bg-highlight-bg/40 text-highlight hover:bg-highlight-bg dark:border-highlight-dark/40 dark:bg-highlight-bg-dark/50 dark:text-highlight-dark dark:hover:bg-highlight-bg-dark";
const lit = `border-highlight dark:border-highlight-dark ${HIGHLIGHT_FILL} ${HIGHLIGHT_INK}`;

/**
 * A button of the palette. The keys of the player do what it is for, so Tab leads past
 * it. One that can do nothing just now has the reason as its description, and takes the
 * press all the same, for the player to tell everybody.
 */
function Key({
  className,
  label,
  description,
  pressed,
  disabled = false,
  onPress,
  children,
}: {
  className: string;
  /** Its name, if that is not what it shows. */
  label?: string;
  description?: string | undefined;
  pressed?: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const descriptionId = useId();
  return (
    <button
      type="button"
      tabIndex={-1}
      className={className}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-disabled={disabled || undefined}
      aria-describedby={description === undefined ? undefined : descriptionId}
      {...pressHandlers(onPress)}
    >
      {children}
      {description !== undefined && (
        <span id={descriptionId} hidden>
          {description}
        </span>
      )}
    </button>
  );
}

/** How many of a number are still to be placed: a bar for each, or a tick for none. */
function Left({ count, n }: { count: number; n: number }) {
  if (count === 0) {
    return (
      <svg className="size-3.5" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="m5 12.5 4.5 4.5L19 7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  // The eight of a large board have little room on a small phone.
  const [gap, bar] =
    n >= 7 ? ["gap-px sm:gap-0.5", "w-0.5"] : ["gap-0.5", "w-[3px]"];
  return (
    <span className={`flex ${gap}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`h-2.5 ${bar} rounded-full bg-current`} />
      ))}
    </span>
  );
}

function Eraser() {
  return (
    <svg className="size-5.5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8.5 5.5H20a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H8.5L2.5 12ZM11 9.2l5.6 5.6M16.6 9.2 11 14.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The buttons under the board, in three rows with a column for each number. The first
 * row highlights a number on the board, and shows how many of it are left. The second
 * one puts a number into the selected cell or takes it out again, and the third one does
 * that with the notes of the cell. So a button always does the same, and there is
 * nothing to switch before a press.
 *
 * In the last column the button that erases stands beside the numbers, and the switch of
 * the automatic candidates beside the notes. Only the switch is a stop for Tab, since no
 * key does the same.
 */
export function Palette({
  state,
  highlight,
  onHighlight,
  onNumber,
  onNote,
  onErase,
  onAutoCandidatesChange,
}: PaletteProps) {
  const { palette } = useMessages();
  const { board, selectedCell, autoCandidates } = state;
  const n = board.length;
  const values = board.map((_, i) => i + 1);
  const placed = board.flatMap((row) => row.map(({ value }) => value));
  const left = (value: number) =>
    Math.max(0, n - placed.filter((other) => other === value).length);
  const cell =
    selectedCell && shownBoard(state)[selectedCell[0]][selectedCell[1]];

  /** Whether a button can do something, and why not. */
  const access = (value: number | null, noting = false) => {
    const reason = entryRefusal(state, value, noting);
    if (reason === null) return {};
    return { disabled: true, description: palette.refused({ reason, value }) };
  };
  const row = (label: string, children: ReactNode) => (
    <div
      role="group"
      aria-label={label}
      className={`grid justify-center ${n >= 7 ? "gap-x-1" : "gap-x-1.5"}`}
      style={{ gridTemplateColumns: `repeat(${n + 1}, minmax(0, 4.5rem))` }}
    >
      {children}
    </div>
  );

  return (
    <div className="mt-3 mb-4 grid w-full max-w-md gap-y-2">
      {row(
        palette.highlights,
        values.map((value) => (
          <Key
            key={value}
            className={`${pillBase} ${highlight === value ? lit : unlit}`}
            label={palette.highlight(value)}
            description={palette.left(left(value))}
            pressed={highlight === value}
            onPress={() => onHighlight(value)}
          >
            <Left count={left(value)} n={n} />
          </Key>
        )),
      )}
      {row(
        palette.numbers,
        <>
          {values.map((value) => {
            const pressed = cell?.value === value;
            return (
              <Key
                key={value}
                className={`${keyBase} h-12 text-xl font-semibold ${pressed ? entered : plain}`}
                pressed={pressed}
                {...access(value)}
                onPress={() => onNumber(value)}
              >
                {value}
              </Key>
            );
          })}
          <Key
            className={`${keyBase} h-12 ${plain}`}
            label={palette.erase}
            {...access(null)}
            onPress={onErase}
          >
            <Eraser />
          </Key>
        </>,
      )}
      {row(
        palette.notes,
        <>
          {values.map((value) => {
            const pressed = cell?.value === null && cell.candidates.has(value);
            const { disabled, description } = access(value, true);
            // A faded button is hard to see as it is.
            const look = pressed ? noted : disabled ? plain : unnoted;
            return (
              <Key
                key={value}
                className={`${keyBase} h-10 text-[0.8125rem] ${look}`}
                label={palette.note(value)}
                pressed={pressed}
                disabled={disabled}
                description={description}
                onPress={() => onNote(value)}
              >
                {value}
              </Key>
            );
          })}
          <PressButton
            role="switch"
            aria-checked={autoCandidates}
            aria-label={palette.autoCandidates}
            title={palette.autoCandidates}
            className={`${keyBase} group h-10 flex-col gap-1 text-[0.6875rem] leading-none font-semibold ${plain}`}
            onPress={() => onAutoCandidatesChange(!autoCandidates)}
          >
            <span
              aria-hidden="true"
              className="relative h-3.5 w-6 flex-none rounded-full border-2 border-current group-aria-checked:bg-current"
            >
              <span className="absolute inset-y-px left-px aspect-square rounded-full bg-current group-aria-checked:right-px group-aria-checked:left-auto group-aria-checked:bg-white dark:group-aria-checked:bg-slate-800" />
            </span>
            {palette.auto}
          </PressButton>
        </>,
      )}
    </div>
  );
}
