import { useState } from "react";
import { loginPath, type Me } from "./account";
import { useText } from "./i18n/language";
import { PlayerIcon, PlayerMark } from "./PlayerMark";
import { playerPath } from "./routes";
import { pickShowName } from "./use-account";
import { useMyLook } from "./use-profiles";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * How others see the visitor, at the foot of a leaderboard with their play on
 * it (docs/design.md, 6.7). A visitor who logged in is asked once their play
 * is ranked, until they answer. `markId` picks the mark beside their play.
 */
export function SeenAs({
  me,
  ranked,
  markId,
}: {
  me: Me;
  ranked: boolean;
  markId: string;
}) {
  const t = useText();
  const { handle } = useMyLook(me.showName === false ? null : me);
  const loggedIn = me.identities.length > 0;

  let content;
  // Without a handle there is nothing to ask, and /settings says why.
  if (loggedIn && (me.showName !== null || handle === null)) {
    const name =
      me.showName && me.publicId !== null && handle !== null ? (
        <a href={playerPath(me.publicId)} className={LINK}>
          @{handle}
        </a>
      ) : (
        t.names.anonymous
      );
    content = (
      <p className={NOTE}>
        {t.names.seenAs(name)}
        {t.common.sentenceGap}
        <a href="/settings" className={LINK}>
          {t.names.change}
        </a>
      </p>
    );
  } else if (!ranked) {
    return null;
  } else if (loggedIn) {
    content = (
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t.names.ask}</legend>
        <NameChoice me={me} markId={markId} />
        <p className={`mt-2 ${NOTE}`}>{t.names.askNote}</p>
      </fieldset>
    );
  } else {
    content = (
      <p className={NOTE}>
        {t.names.logIn(
          <a href={loginPath(window.location.pathname)} className={LINK}>
            {t.common.logIn}
          </a>,
        )}
      </p>
    );
  }
  // The answer takes the question's place, which a screen reader then reads.
  return (
    <div
      aria-live="polite"
      className="mt-2 border-t border-gray-200 px-3 pt-3 pb-2 dark:border-slate-700"
    >
      {content}
    </div>
  );
}

const CARD =
  "flex max-w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium disabled:cursor-default disabled:opacity-60";
const PLAIN =
  "border-gray-300 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:hover:border-slate-500 dark:hover:bg-slate-700/50";
const PICKED =
  "border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-950";

/**
 * The two ways others can see the visitor, each as they would: by icon and
 * name, or as Anonymous with the mark that `markId` picks. Picking one saves
 * it. `picked` is whether others see the name now, for a page that shows it.
 */
export function NameChoice({
  me,
  markId,
  picked,
}: {
  me: Me;
  markId: string;
  picked?: boolean;
}) {
  const t = useText();
  const { handle, icons } = useMyLook(me);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");

  const button = (showName: boolean) => ({
    type: "button" as const,
    disabled: status === "saving",
    "aria-pressed": picked === undefined ? undefined : picked === showName,
    className: `${CARD} ${picked === showName ? PICKED : PLAIN}`,
    onClick: () => {
      setStatus("saving");
      pickShowName(showName).then(
        () => setStatus("idle"),
        () => setStatus("failed"),
      );
    },
  });
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {handle !== null && (
          <button {...button(true)}>
            <PlayerIcon
              icons={icons}
              id={me.publicId ?? me.uid}
              className="size-6 shrink-0"
            />
            <span className="truncate">@{handle}</span>
          </button>
        )}
        <button {...button(false)}>
          <PlayerMark id={markId} className="size-6 shrink-0" />
          {t.names.anonymous}
        </button>
      </div>
      {status === "failed" && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {t.names.saveFailed}
        </p>
      )}
    </>
  );
}
