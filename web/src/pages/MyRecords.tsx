import { Fragment } from "react";
import { useText } from "../i18n/language";
import PlayDays from "../PlayDays";
import { HISTORY_LIMIT, type MyPlays } from "../plays";
import { archivePath, GENRES, playerPath } from "../routes";
import { useMe } from "../use-account";
import { useMyPlays } from "../use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
/** Today's puzzles of every genre, on the top page. */
const TODAY = "/#today";

/** The visitor's records, at /me: their streak and their latest plays. */
export default function MyRecords() {
  const t = useText();
  const state = useMyPlays();
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.records.heading}</h1>
      <p className={`mt-1 min-h-5 ${NOTE}`}>
        <WhoSees />
      </p>
      {state.status === "loading" && (
        <p className="mt-6">{t.records.loading}</p>
      )}
      {state.status === "ok" && <Records myPlays={state.myPlays} />}
      {state.status === "error" && (
        <p className="mt-6">{t.records.error(state.message)}</p>
      )}
    </main>
  );
}

/**
 * Where the records are kept, or how others see them once the visitor has
 * logged in (docs/design.md, 6.7).
 */
function WhoSees() {
  const t = useText();
  const state = useMe();
  if (state.status === "loading") return null;
  if (state.status === "error" || state.me.identities.length === 0) {
    return t.records.kept;
  }
  const { showName, publicId } = state.me;
  if (showName && publicId !== null) {
    return t.records.shown(
      <a href={playerPath(publicId)} className={LINK}>
        {t.records.yourPage}
      </a>,
    );
  }
  return (
    <>
      {t.names.seenAs(t.names.anonymous)}
      {t.common.sentenceGap}
      <a href="/settings" className={LINK}>
        {t.names.change}
      </a>
    </>
  );
}

/** The streak, then the plays by date, newest first. */
function Records({ myPlays }: { myPlays: MyPlays }) {
  const t = useText();
  const missed = (
    <p className={`mt-2 ${NOTE}`}>
      {t.records.missed}
      {GENRES.map((genre, i) => (
        <Fragment key={genre}>
          {i > 0 ? " · " : t.common.sentenceGap}
          <a href={archivePath(genre)} className={LINK}>
            {t.genres[genre]}
          </a>
        </Fragment>
      ))}
    </p>
  );
  if (myPlays.plays.length === 0) {
    return (
      <>
        <p className="mt-6">
          {t.records.none}
          {t.common.sentenceGap}
          <a href={TODAY} className={LINK}>
            {t.common.todaysPuzzles}
          </a>
        </p>
        {missed}
      </>
    );
  }
  return (
    <>
      <p className="mt-6">
        {myPlays.streak > 0 ? (
          <span className="font-semibold">{t.streak.long(myPlays.streak)}</span>
        ) : (
          t.records.noStreak(
            <a href={TODAY} className={LINK}>
              {t.records.todaysPuzzles}
            </a>,
          )
        )}
      </p>
      {missed}
      <PlayDays plays={myPlays.plays} mine replays />
      {myPlays.plays.length >= HISTORY_LIMIT && (
        <p className={`mt-6 ${NOTE}`}>{t.records.latest(HISTORY_LIMIT)}</p>
      )}
    </>
  );
}
