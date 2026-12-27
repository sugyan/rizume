import { linkButton } from "./button";
import { Icon } from "./Icon";
import type { DialogMessages, FrameMessages } from "./messages";
import { PressButton } from "./PressButton";

const helpIcon = (
  <Icon size="size-6">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 2.6-2.9 4" />
    <path d="M12 17.5h.01" />
  </Icon>
);

interface HeaderProps {
  messages: FrameMessages & Pick<DialogMessages, "howToPlay">;
  /** The name of the puzzle, as the heading of the page. */
  title?: string | undefined;
  /** The name of the difficulty. */
  difficulty?: string | undefined;
  onShowHowToPlay?: (() => void) | undefined;
  onNewPuzzle?: (() => void) | undefined;
}

/**
 * The line over the board: which puzzle it is and how hard, the rules, and the way
 * to another puzzle.
 *
 * It is one line on a phone too, and in a narrow column beside a board, where the
 * name gets smaller. The buttons are higher than the line, for a finger, and take
 * no more room for it.
 */
export function Header({
  messages,
  title,
  difficulty,
  onShowHowToPlay,
  onNewPuzzle,
}: HeaderProps) {
  if (!(title || difficulty || onShowHowToPlay || onNewPuzzle)) return null;
  return (
    <div data-slot="header" className="@container mx-auto w-full max-w-md">
      <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-3 @max-[19rem]:gap-x-1">
        {title && (
          <h1 className="m-0 text-2xl leading-8 font-bold whitespace-nowrap @max-[21rem]:text-xl @max-[19rem]:text-base">
            {title}
          </h1>
        )}
        {difficulty && (
          <span className="rounded bg-slate-200 px-2 py-0.5 text-xs whitespace-nowrap text-gray-900 dark:bg-slate-700 dark:text-slate-100">
            <span aria-hidden="true">{difficulty}</span>
            <span className="sr-only">
              {messages.difficultyLabel(difficulty)}
            </span>
          </span>
        )}
        {onShowHowToPlay && (
          <div className="-my-1.5 -mr-1 -ml-2.5">
            <PressButton
              aria-label={messages.howToPlay}
              title={messages.howToPlay}
              className="flex size-11 cursor-pointer touch-manipulation items-center justify-center border-0 bg-transparent p-0 text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100"
              onPress={onShowHowToPlay}
            >
              {helpIcon}
            </PressButton>
          </div>
        )}
        {onNewPuzzle && (
          <div className="-my-1.5 ml-auto">
            <PressButton
              className={`${linkButton} pr-0 whitespace-nowrap`}
              onPress={onNewPuzzle}
            >
              {messages.newPuzzle}
            </PressButton>
          </div>
        )}
      </div>
    </div>
  );
}

interface MadeOfProps {
  messages: FrameMessages;
  /** The names of what was chosen in the form, in its order. */
  choices: readonly string[];
  /** The name of the difficulty that was asked for, or `null` for any. */
  difficulty: string | null;
  seed: string;
}

/**
 * The line under a puzzle of the form: what gives the same puzzle again. On a phone
 * the seed has a line of its own. One tap or click selects it, to copy it.
 */
export function MadeOf({ messages, choices, difficulty, seed }: MadeOfProps) {
  const [before, after] = messages.seedOf(seed).split(seed);
  return (
    <p className="m-0 flex flex-wrap justify-center gap-x-2 text-center text-xs leading-5 text-gray-600 dark:text-slate-400">
      <span>{messages.madeOf(choices, difficulty)}</span>
      <span className="max-sm:basis-full sm:before:mr-2 sm:before:content-['·']">
        {before}
        <span className="tabular-nums select-all">{seed}</span>
        {after}
      </span>
    </p>
  );
}
