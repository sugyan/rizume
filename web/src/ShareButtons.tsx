import { useState } from "react";
import { useText } from "./i18n/language";
import { ShareIcon } from "./icons";

const BUTTON =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm font-medium hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:hover:border-slate-500 dark:hover:bg-slate-700/50";

/** A text to share, with what the button for it says. */
export interface Shared {
  label: string;
  text: string;
}

/**
 * Whether to share through the system's share sheet. That is for phones and
 * tablets, which have the player's apps on it. A computer's sheet, where the
 * browser has one, leaves out X and Bluesky.
 */
function usesShareSheet(): boolean {
  return (
    typeof navigator.share === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

/**
 * The errors of a share sheet that say nothing went wrong: the player closed
 * it, or pressed the button again while it was opening.
 */
const HARMLESS = ["AbortError", "InvalidStateError"];

/**
 * A button for each text that a player can share of their results
 * (docs/design.md, 6.3). It opens the system's share sheet on a phone, and
 * elsewhere shows the text, with ways to copy and to post it.
 */
export default function ShareButtons({
  texts,
  className,
}: {
  texts: readonly Shared[];
  className?: string;
}) {
  const [shown, setShown] = useState<number | null>(null);

  const press = async (index: number) => {
    if (!usesShareSheet()) {
      setShown(shown === index ? null : index);
      return;
    }
    try {
      // The link is only in the text: given both, a sheet's Copy takes one.
      await navigator.share({ text: texts[index].text });
    } catch (error) {
      if (error instanceof DOMException && HARMLESS.includes(error.name)) {
        return;
      }
      setShown(index);
    }
  };

  return (
    <div className={className}>
      <div className="flex flex-wrap justify-center gap-2">
        {texts.map(({ label }, index) => (
          <button
            key={index}
            type="button"
            onClick={() => press(index)}
            aria-expanded={shown === index}
            className={BUTTON}
          >
            <ShareIcon className="-ml-0.5 size-4.5" />
            {label}
          </button>
        ))}
      </div>
      {shown !== null && <SharedText key={shown} text={texts[shown].text} />}
    </div>
  );
}

/** A text to share as it is, with ways to copy and to post it. */
function SharedText({ text }: { text: string }) {
  const t = useText();
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const query = `?text=${encodeURIComponent(text)}`;
  return (
    <div className="mt-3">
      <p className="rounded-lg bg-gray-100 px-3 py-2.5 text-left text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap dark:bg-slate-900">
        {text}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopy("copied");
            } catch {
              setCopy("failed");
            }
          }}
          className={BUTTON}
        >
          <span aria-live="polite">
            {copy === "copied" ? t.share.copied : t.share.copy}
          </span>
        </button>
        <a
          href={`https://x.com/intent/tweet${query}`}
          target="_blank"
          rel="noreferrer"
          className={BUTTON}
        >
          {t.share.post("X")}
        </a>
        <a
          href={`https://bsky.app/intent/compose${query}`}
          target="_blank"
          rel="noreferrer"
          className={BUTTON}
        >
          {t.share.post("Bluesky")}
        </a>
      </div>
      {copy === "failed" && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {t.share.copyFailed}
        </p>
      )}
    </div>
  );
}
