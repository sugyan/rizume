import { Fragment } from "react";
import { isLoggedIn } from "../account";
import { useText } from "../i18n/language";
import type { Records as RecordsOfVisitor } from "../plays";
import RecordsView from "../records/RecordsView";
import { archivePath, GENRES, playerPath } from "../routes";
import { useMe } from "../use-account";
import { useMyRecords } from "../use-plays";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/** The visitor's records, at /me. */
export default function MyRecords() {
  const t = useText();
  const state = useMyRecords();
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10 lg:max-w-5xl">
      <h1 className="text-3xl font-bold">{t.records.heading}</h1>
      <p className={`mt-1 min-h-5 ${NOTE}`}>
        <WhoSees />
      </p>
      {state.status === "loading" && (
        <p className="mt-6">{t.records.loading}</p>
      )}
      {state.status === "ok" && <Records records={state.records} />}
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
  if (state.status === "error" || !isLoggedIn(state.me)) {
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

/** What the visitor has solved, if anything, and what else they still can. */
function Records({ records }: { records: RecordsOfVisitor }) {
  const t = useText();
  const missed = (
    <p className={`mt-1 ${NOTE}`}>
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
  if (records.plays.length === 0) {
    return (
      <>
        <p className="mt-6">
          {t.records.none}
          {t.common.sentenceGap}
          <a href="/#today" className={LINK}>
            {t.common.todaysPuzzles}
          </a>
        </p>
        {missed}
      </>
    );
  }
  return (
    <RecordsView records={records} replays>
      {missed}
    </RecordsView>
  );
}
