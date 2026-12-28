import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { focusedNear, show } from "./dom";
import { Icon } from "./Icon";
import type { ControlsMessages } from "./messages";
import { ignoreHeldKey } from "./press";
import { PressButton } from "./PressButton";

/**
 * For how long the buttons take no press after the panel has opened, and the one
 * that leads on after it has turned into another one, in ms: a second click or tap
 * that comes sooner was meant for what stood there before.
 */
export const HINT_SETTLE_MS = 400;

/** A hint, of which the panel shows one part at a time. */
export interface ShownHint {
  /** The name of the technique, or what this part is about. */
  name: string;
  /** The part on show, counted from 0, and how many there are. */
  part: number;
  parts: number;
  /** What this part says. */
  text: ReactNode;
  /** The button of the last part, which ends the hint. */
  action: { label: string; onPress: () => void };
  /** Makes the name a button that tells more, by what a screen reader calls it. */
  about?: { label: string; onPress: () => void } | undefined;
}

interface HintPanelProps {
  messages: ControlsMessages;
  /** `null` while no hint is open. */
  hint: ShownHint | null;
  onPart: (part: number) => void;
  onClose: () => void;
  /** The player, which the panel takes the focus from. */
  player: RefObject<HTMLElement | null>;
}

/** As wide as the box around it, whatever the length of the text. */
const panelClass =
  "mx-auto my-2 w-0 min-w-[min(100%,28rem)] scroll-my-2 rounded-md border border-amber-500 bg-amber-50 text-gray-900 dark:border-amber-600 dark:bg-slate-800 dark:text-slate-100";

const plainButton =
  "flex size-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-md text-gray-600 select-none hover:bg-amber-100 dark:text-slate-300 dark:hover:bg-slate-700";

const primaryButton =
  "h-10 shrink-0 cursor-pointer touch-manipulation rounded-md border border-amber-700 bg-amber-700 px-3 text-sm font-semibold whitespace-nowrap text-white select-none hover:bg-amber-800 dark:border-amber-500 dark:bg-amber-500 dark:text-slate-900 dark:hover:bg-amber-400";

/**
 * A hint in words, for the place right after the board that it speaks of, which
 * stays in view with it where the window has the room. It comes in parts, so that a
 * player who only wants to know where to look can close it before it gives more
 * away: first the technique and the place, and in the last part what follows and
 * the button that does it on the board.
 *
 * The buttons are beside the name, over the text, and so stay where they are when
 * the text gets longer.
 *
 * It takes the focus when it opens, and gives it back when it closes. Without a hint
 * there is only the live region, in which a screen reader hears the first part, too.
 */
export function HintPanel({
  messages,
  hint,
  onPart,
  onClose,
  player,
}: HintPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const open = hint !== null;
  const part = hint?.part;
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    show(panel.previousElementSibling);
    show(panel);
  }, [open, part]);

  return (
    <section
      ref={panelRef}
      data-slot="hint"
      aria-label={open ? messages.hint : undefined}
      className={open ? panelClass : "sr-only"}
      onKeyDown={(event) => {
        ignoreHeldKey(event);
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
    >
      {hint && (
        <Head
          messages={messages}
          hint={hint}
          onPart={onPart}
          onClose={onClose}
          player={player}
        />
      )}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="space-y-1.5 px-3 pb-2.5 text-sm leading-snug"
      >
        {hint && (
          // New elements for each part, so that all of it is read out.
          <Fragment key={part}>
            <p className="sr-only">{hint.name}</p>
            {hint.parts > 1 && (
              <p className="sr-only">
                {messages.hintPart(hint.part + 1, hint.parts)}
              </p>
            )}
            {hint.text}
          </Fragment>
        )}
      </div>
    </section>
  );
}

function Head({
  messages,
  hint: { name, part, parts, action, about },
  onPart,
  onClose,
  player,
}: Pick<HintPanelProps, "messages" | "onPart" | "onClose" | "player"> & {
  hint: ShownHint;
}) {
  const headRef = useRef<HTMLDivElement>(null);
  const leadingRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const head = headRef.current;
    if (!head) return;
    const before = focusedNear(head);
    const nowhere = before === null || before === head.ownerDocument.body;
    if (nowhere || player.current?.contains(before)) {
      leadingRef.current?.focus({ preventScroll: true });
    }
    // It runs just before the buttons leave the page.
    return () => {
      const focused = focusedNear(head);
      if (nowhere || !head.contains(focused)) return;
      // Whoever uses the keys has to see where the focus is.
      const preventScroll = !focused?.matches(":focus-visible");
      (before as HTMLElement).focus({ preventScroll });
    };
  }, [player]);

  const last = part === parts - 1;
  const leading = last ? "action" : "next";
  /** Which of the two the presses are for by now. */
  const [settled, setSettled] = useState<string | null>(null);
  useEffect(() => {
    if (settled === leading) return;
    const timer = setTimeout(() => setSettled(leading), HINT_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [settled, leading]);
  const opening = settled === null;

  return (
    <div
      ref={headRef}
      data-settling={settled === leading ? undefined : ""}
      className="flex flex-wrap items-center gap-x-1 pt-1 pr-1 pl-3"
    >
      {/* A name can be one long word, which would push the buttons out of the
          panel: it breaks inside where it has to, in the button as well. Where the
          buttons leave it next to nothing, they go under it. */}
      <h2 className="m-0 flex min-h-8 min-w-0 flex-[1_1_5rem] items-center text-sm leading-tight font-bold wrap-anywhere text-amber-900 dark:text-amber-200">
        {about ? (
          <PressButton
            className="flex min-h-10 cursor-pointer touch-manipulation items-center gap-1.5 text-left hover:underline"
            aria-label={about.label}
            onPress={() => {
              if (!opening) about.onPress();
            }}
          >
            <span className="min-w-0">{name}</span>
            <Icon size="size-4.5 shrink-0">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-2.9 2.6-2.9 4" />
              <path d="M12 17.5h.01" />
            </Icon>
          </PressButton>
        ) : (
          name
        )}
      </h2>
      <div className="ml-auto flex items-center gap-1">
        {parts > 1 && (
          <span
            aria-hidden="true"
            className="shrink-0 pr-1 text-xs text-gray-600 tabular-nums dark:text-slate-400"
          >
            {part + 1}/{parts}
          </span>
        )}
        {part > 0 && (
          <PressButton
            className={plainButton}
            aria-label={messages.hintBack}
            onPress={() => {
              // This button goes with the second part, and the focus must not.
              if (part === 1)
                leadingRef.current?.focus({ preventScroll: true });
              onPart(part - 1);
            }}
          >
            <Icon>
              <path d="m15 18-6-6 6-6" />
            </Icon>
          </PressButton>
        )}
        <PressButton
          ref={leadingRef}
          className={primaryButton}
          onPress={() => {
            if (settled !== leading) return;
            if (last) action.onPress();
            else onPart(part + 1);
          }}
        >
          {last ? action.label : messages.hintNext}
        </PressButton>
        <PressButton
          className={plainButton}
          aria-label={messages.hintClose}
          onPress={() => {
            if (!opening) onClose();
          }}
        >
          <Icon>
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </Icon>
        </PressButton>
      </div>
    </div>
  );
}
