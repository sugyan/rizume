import { Good } from "./CheckResult";
import { busyIcon, controlButton } from "./Controls";
import { Icon } from "./Icon";
import type { ControlsMessages } from "./messages";
import { ignoreHeldKey } from "./press";
import { pressHandlers } from "./tap";

/**
 * That the board is solved, for the line right under the buttons. The rest of the
 * celebration is up to the board and the page.
 */
export function Solved({ messages }: { messages: ControlsMessages }) {
  return (
    <span className="text-base/5">
      <Good>{messages.solved}</Good>
    </span>
  );
}

/**
 * The way on from a solved puzzle, as large as the buttons of `Controls`, for the
 * place beside `Solved`. One that is busy says so with its label and takes no
 * press. It is not disabled, which would take the focus from it.
 */
export function NextPuzzleButton({
  label,
  onPress,
  busy,
}: {
  label: string;
  onPress: () => void;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      className={`${controlButton} min-w-24 border-blue-700 bg-blue-700 px-2 font-semibold text-white not-aria-disabled:hover:bg-blue-800 aria-disabled:cursor-progress aria-disabled:opacity-60 dark:border-blue-500 dark:bg-blue-600 dark:not-aria-disabled:hover:bg-blue-700`}
      onKeyDown={ignoreHeldKey}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      {...pressHandlers((_button, count) => {
        if (!busy && count !== 2) onPress();
      })}
    >
      <span className={busy ? busyIcon : undefined}>
        <Icon>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </Icon>
      </span>
      {label}
    </button>
  );
}
