import { busyIcon, controlButton } from "../../shared/Controls";
import { ignoreHeldKey, isDoubleClick } from "../../shared/press";
import type { Texts } from "../messages/types";

/**
 * The way on from a solved puzzle, as large as the buttons of `Controls`. While
 * the next puzzle is in the making it says so and takes no press.
 */
export function NextPuzzleButton({
  onClick,
  pending,
  texts,
}: {
  onClick: () => void;
  pending: boolean;
  texts: Texts;
}) {
  return (
    <button
      type="button"
      className={`${controlButton} min-w-24 px-2 border-blue-700 bg-blue-700 font-semibold text-white hover:bg-blue-800 dark:border-blue-500 dark:bg-blue-600 dark:hover:bg-blue-700 aria-disabled:cursor-progress aria-disabled:opacity-60`}
      onClick={(event) => {
        if (!pending && !isDoubleClick(event)) onClick();
      }}
      onKeyDown={ignoreHeldKey}
      // It is not disabled, which would take the focus from it.
      aria-busy={pending}
      aria-disabled={pending || undefined}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`size-5 ${pending ? busyIcon : ""}`}
        aria-hidden="true"
      >
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </svg>
      {pending ? texts.form.generating : texts.nextPuzzle}
    </button>
  );
}
