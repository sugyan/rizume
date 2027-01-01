import type { ReactNode } from "react";
import { loginPath, type Me } from "./account";
import { useText } from "./i18n/language";
import { PlayerIcon, PlayerMark } from "./PlayerMark";
import { AskReplays } from "./ReplayChoice";
import { playerPath } from "./routes";
import SavedChoice from "./SavedChoice";
import { pickShowName } from "./use-account";
import { useMyLook } from "./use-profiles";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * What others see of the visitor, at the foot of a leaderboard with their play
 * on it (docs/design.md, 6.7): who they are, and whether their replays are
 * open, where the plays have any. The visitor is asked about one and then the
 * other, until they answer: about their name only after they logged in, once
 * their play is ranked. `markId` picks the mark beside their play.
 */
export function SeenAs({
  me,
  ranked,
  markId,
  replays: hasReplays,
}: {
  me: Me;
  ranked: boolean;
  markId: string;
  /** Whether the leaderboard's plays have replays. */
  replays: boolean;
}) {
  const t = useText();
  const { handle } = useMyLook(me.showName === false ? null : me);
  const loggedIn = me.identities.length > 0;
  // Without a handle there is nothing to ask, and /settings says why.
  const nameOpen = loggedIn && me.showName === null && handle !== null;

  let content;
  if (nameOpen && ranked) {
    content = (
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t.names.ask}</legend>
        <NameChoice me={me} markId={markId} />
        <p className={`mt-2 ${NOTE}`}>{t.names.askNote}</p>
      </fieldset>
    );
  } else {
    let name: ReactNode = null;
    if (loggedIn && !nameOpen) {
      name = t.names.seenAs(
        me.showName && me.publicId !== null && handle !== null ? (
          <a href={playerPath(me.publicId)} className={LINK}>
            @{handle}
          </a>
        ) : (
          t.names.anonymous
        ),
      );
    } else if (!loggedIn && ranked) {
      name = t.names.logIn(
        <a href={loginPath(window.location.pathname)} className={LINK}>
          {t.common.logIn}
        </a>,
      );
    }
    const replays =
      hasReplays && me.showReplays !== null
        ? t.replays.whoCan(me.showReplays)
        : null;
    const askReplays = hasReplays && me.showReplays === null;
    if (name === null && replays === null && !askReplays) return null;
    content = (
      <>
        {(name !== null || replays !== null) && (
          <p className={NOTE}>
            {name}
            {t.common.sentenceGap}
            {replays}
            {t.common.sentenceGap}
            {(loggedIn || replays !== null) && (
              <a href="/settings" className={LINK}>
                {t.names.change}
              </a>
            )}
          </p>
        )}
        {askReplays && <AskReplays />}
      </>
    );
  }
  // The answer takes the question's place, which a screen reader then reads.
  return (
    <div
      aria-live="polite"
      className="mt-2 space-y-3 border-t border-gray-200 px-3 pt-3 pb-2 dark:border-slate-700"
    >
      {content}
    </div>
  );
}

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
  const anonymous = {
    value: false,
    label: (
      <>
        <PlayerMark id={markId} className="size-6 shrink-0" />
        {t.names.anonymous}
      </>
    ),
  };
  const named = {
    value: true,
    label: (
      <>
        <PlayerIcon
          icons={icons}
          id={me.publicId ?? me.uid}
          className="size-6 shrink-0"
        />
        <span className="truncate">@{handle}</span>
      </>
    ),
  };
  return (
    <SavedChoice
      answers={handle === null ? [anonymous] : [named, anonymous]}
      picked={picked}
      save={pickShowName}
    />
  );
}
