import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { liesIn } from "./dom";
import { Icon } from "./Icon";
import type { DialogMessages } from "./messages";
import { pressHandlers } from "./tap";

/** Closes the dialog that a button is in, with an answer for `onClose`. */
function closeDialog(button: Element, answer = "") {
  button.closest("dialog")?.close(answer);
}

/**
 * Closes a dialog on Escape. The browser would do that as well, but it does
 * not mark the key as used, and code of the page that does something of its own
 * on Escape could not tell that this one was for the dialog.
 */
function closeOnEscape(
  dialog: HTMLDialogElement,
  event: Pick<KeyboardEvent, "key" | "defaultPrevented" | "preventDefault">,
) {
  if (event.key !== "Escape" || event.defaultPrevented || !dialog.open) return;
  event.preventDefault();
  dialog.close();
}

/**
 * Whether another modal dialog lies over this one: one that neither holds it
 * nor lies in it. The page does not tell which of the two was opened later,
 * and need not: where it was this one, the browser closes it on Escape.
 */
function isCovered(dialog: HTMLDialogElement): boolean {
  try {
    const modals = dialog.ownerDocument.querySelectorAll("dialog:modal");
    return [...modals].some(
      (other) => !liesIn(dialog, other) && !liesIn(other, dialog),
    );
  } catch {
    // Not every browser that has modal dialogs knows the selector.
    return false;
  }
}

/** How many dialogs hold the page, and what lets go of it. */
let holders = 0;
let letGo = () => {};

/**
 * Keeps the page behind a dialog from scrolling. The page gives up the room of
 * its scroll bar, which the veil could not cover, and keeps as much free at its
 * edge, so that nothing on it moves. Returns what ends all that.
 */
function holdPage({ documentElement: page }: Document): () => void {
  holders += 1;
  if (holders === 1) {
    const { style } = page;
    const { overflow, scrollbarGutter, paddingRight } = style;
    const widthOf = () => page.getBoundingClientRect().width;
    const before = widthOf();
    style.overflow = "hidden";
    style.scrollbarGutter = "auto";
    style.paddingRight = `${widthOf() - before}px`;
    letGo = () => {
      Object.assign(style, { overflow, scrollbarGutter, paddingRight });
    };
  }
  return () => {
    holders -= 1;
    if (holders === 0) letGo();
  };
}

interface DialogProps {
  /** The id of the heading that names the dialog. */
  labelledBy: string;
  /** The id of the text that describes it. */
  describedBy?: string;
  /** What has the focus when the dialog opens. */
  initialFocus: RefObject<HTMLElement | null>;
  /** The class for how wide the dialog gets. */
  width: string;
  /**
   * Called once the dialog has closed, with the answer that `closeDialog` gave.
   * There is none after Escape and after a press beside the dialog.
   */
  onClose: (answer: string) => void;
  children: ReactNode;
}

/**
 * A window over the page, open for as long as it is rendered. It is a native
 * modal `<dialog>`: the browser keeps the focus and the pointer inside and gives
 * the focus back to what had it before.
 */
function Dialog({
  labelledBy,
  describedBy,
  initialFocus,
  width,
  onClose,
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The cleanup below closes the dialog too, and that is no answer of the
  // player: under StrictMode the dialog would shut as soon as it opens.
  const closedByCleanupRef = useRef(false);
  // Whether the pointer went down beside the panel.
  const downBesideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const release = holdPage(dialog.ownerDocument);
    dialog.showModal();
    initialFocus.current?.focus();
    // While nothing has the focus, a key belongs to the body. The dialog still
    // gets it, unless it is for a dialog of the page that lies over this one.
    const { body } = dialog.ownerDocument;
    const onBodyKey = (event: KeyboardEvent) => {
      if (event.target === body && !isCovered(dialog)) {
        closeOnEscape(dialog, event);
      }
    };
    body.addEventListener("keydown", onBodyKey);
    return () => {
      body.removeEventListener("keydown", onBodyKey);
      release();
      if (!dialog.open) return;
      closedByCleanupRef.current = true;
      dialog.close();
    };
  }, [initialFocus]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClose={(event) => {
        if (closedByCleanupRef.current) closedByCleanupRef.current = false;
        else onClose(event.currentTarget.returnValue);
      }}
      onKeyDown={(event) => closeOnEscape(event.currentTarget, event)}
      // The panel fills the dialog up to its padding, so what happens on the
      // dialog itself happens beside the panel. A click does also when the
      // pointer went down in the panel, to select text, and up beside it, and
      // the click of the tap that opened the dialog can. Those close nothing.
      onPointerDown={(event) => {
        downBesideRef.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const { currentTarget: dialog, target } = event;
        if (downBesideRef.current && target === dialog) dialog.close();
        downBesideRef.current = false;
      }}
      className={`m-auto w-full border-0 bg-transparent p-4 text-gray-900 scheme-light backdrop:bg-black/50 dark:text-slate-100 dark:scheme-dark dark:backdrop:bg-black/60 [&:lang(ja)]:[word-break:auto-phrase] ${width}`}
    >
      {children}
    </dialog>
  );
}

const panel = "rounded-lg bg-white dark:bg-slate-800";

const button =
  "min-h-11 cursor-pointer touch-manipulation rounded-md border px-4 text-sm font-medium select-none";
const plainButton = `${button} border-gray-400 bg-white text-gray-900 hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`;
const dangerButton = `${button} border-red-700 bg-red-700 text-white hover:bg-red-800`;

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Asks before something is thrown away. The focus starts on Cancel, so that a
 * key pressed in haste throws nothing away.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [titleId, messageId] = [useId(), useId()];
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      labelledBy={titleId}
      describedBy={messageId}
      initialFocus={cancelRef}
      width="max-w-sm"
      onClose={(answer) => (answer === "confirm" ? onConfirm() : onCancel())}
    >
      <div className={`${panel} p-6`}>
        <h2 id={titleId} className="m-0 text-lg font-semibold">
          {title}
        </h2>
        <p id={messageId} className="mt-2 mb-5 text-sm leading-relaxed">
          {message}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            className={plainButton}
            {...pressHandlers((button) => closeDialog(button))}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={dangerButton}
            {...pressHandlers((button) => closeDialog(button, "confirm"))}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

interface HelpDialogProps {
  messages: DialogMessages;
  /** What scrolls in the window, for a player that brings a part into view. */
  contentRef?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: ReactNode;
}

/**
 * The window that explains a puzzle. Its title and the × stay in view over the
 * text, which scrolls and ends with a button that closes the window as well.
 */
export function HelpDialog({
  messages,
  contentRef,
  onClose,
  children,
}: HelpDialogProps) {
  const titleId = useId();
  const ownRef = useRef<HTMLDivElement>(null);
  const content = contentRef ?? ownRef;
  return (
    <Dialog
      labelledBy={titleId}
      initialFocus={content}
      width="max-w-xl"
      onClose={onClose}
    >
      <div
        className={`${panel} flex max-h-[min(85dvh,calc(100dvh-4.5rem))] flex-col`}
      >
        <header className="flex items-center justify-between border-b border-gray-300 py-1.5 pr-2 pl-5 dark:border-slate-600">
          <h2 id={titleId} className="m-0 text-lg font-bold">
            {messages.howToPlay}
          </h2>
          <button
            type="button"
            className="flex size-11 cursor-pointer touch-manipulation items-center justify-center rounded-md border-0 bg-transparent p-0 text-gray-600 select-none hover:bg-gray-200 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label={messages.close}
            {...pressHandlers((button) => closeDialog(button))}
          >
            <Icon>
              <path d="M6 6 18 18" />
              <path d="M18 6 6 18" />
            </Icon>
          </button>
        </header>
        {/* It has the focus at first, so that the keys scroll it. */}
        <div
          ref={content}
          role="region"
          aria-labelledby={titleId}
          tabIndex={0}
          // A <nav> with links to its parts, if a player has one, keeps to its
          // top. What gets the focus is not to be brought into view behind it.
          className="flex flex-col gap-6 overflow-y-auto overscroll-contain rounded-b-lg px-5 pb-4 text-sm leading-relaxed not-has-[>nav]:pt-4 has-[>nav]:scroll-pt-14 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"
        >
          {children}
          <button
            type="button"
            className={`${plainButton} w-full shrink-0`}
            {...pressHandlers((button) => closeDialog(button))}
          >
            {messages.gotIt}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
