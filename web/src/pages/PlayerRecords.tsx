import { useEffect } from "react";
import { useText } from "../i18n/language";
import PlayDays from "../PlayDays";
import type { PlayerRecords as RecordsOfPlayer } from "../player";
import { PlayerIcon } from "../PlayerMark";
import { HISTORY_LIMIT } from "../plays";
import { pageTitle } from "../title";
import { useMe } from "../use-account";
import { usePlayer } from "../use-player";
import { useLook } from "../use-profiles";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * A player's records, as others see them, at /players/{id}: who they are,
 * their streak and their latest plays (docs/design.md, 6.7).
 */
export default function PlayerRecords({ id }: { id: string }) {
  const t = useText();
  const state = usePlayer(id);
  const records = state.status === "ok" ? state.records : null;
  const { handle, icons } = useLook(records && records.player);
  const name = handle === null ? t.names.anonymous : `@${handle}`;

  const title = records === null ? t.player.heading : t.titles.player(name);
  useEffect(() => {
    document.title = pageTitle(title);
  }, [title]);

  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      {/* Players show who they are to each other, not to search engines. */}
      <meta name="robots" content="noindex" />
      {state.status === "loading" && <p>{t.player.loading}</p>}
      {state.status === "error" && <p>{t.player.error(state.message)}</p>}
      {state.status === "ok" && records === null && <NoPlayer />}
      {records !== null && (
        <>
          <div className="flex items-center gap-4">
            <PlayerIcon icons={icons} id={id} className="size-16 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold break-words">{name}</h1>
              {handle !== null && (
                <a
                  // By DID, since a handle can pass to another account.
                  href={`https://bsky.app/profile/${records.player.subject}`}
                  className={`text-sm ${LINK}`}
                >
                  {t.player.profile}
                </a>
              )}
            </div>
          </div>
          <Records records={records} />
        </>
      )}
    </main>
  );
}

/** The streak, then the plays by date, newest first. */
function Records({
  records: { player, showReplays, streak, plays },
}: {
  records: RecordsOfPlayer;
}) {
  const t = useText();
  const me = useMe();
  return (
    <>
      {me.status === "ok" && me.me.publicId === player.id && (
        <p className={`mt-4 ${NOTE}`}>
          {t.player.yours}
          {t.common.sentenceGap}
          <a href="/settings" className={LINK}>
            {t.names.change}
          </a>
        </p>
      )}
      {streak > 0 && (
        <p className="mt-6 font-semibold">{t.streak.long(streak)}</p>
      )}
      {plays.length === 0 ? (
        <p className="mt-6">{t.player.none}</p>
      ) : (
        <PlayDays plays={plays} replays={showReplays} />
      )}
      {plays.length >= HISTORY_LIMIT && (
        <p className={`mt-6 ${NOTE}`}>{t.player.latest(HISTORY_LIMIT)}</p>
      )}
    </>
  );
}

/**
 * For an id that nobody shows their records under. The Worker doesn't tell a
 * player who hides their name from an id that was never issued.
 */
function NoPlayer() {
  const t = useText();
  return (
    <div className="pt-6 text-center">
      <h1 className="text-2xl font-bold">{t.player.notFound}</h1>
      <p className="mt-3">{t.player.notFoundNote}</p>
      <p className="mt-3">
        <a href="/" className={LINK}>
          {t.notFound.home}
        </a>
      </p>
    </div>
  );
}
