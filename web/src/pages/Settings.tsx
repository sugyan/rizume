import { useEffect, useState } from "react";
import {
  accountName,
  blueskyAccount,
  hasGoogleAccount,
  isLoggedIn,
  logOut,
  loginPath,
  parseLoginSearch,
  type Me,
} from "../account";
import { APPEARANCES, pickAppearance, useAppearance } from "../appearance";
import { look } from "../bluesky";
import {
  LANGUAGE_NAMES,
  LANGUAGES,
  pickLanguage,
  useLanguage,
  useText,
} from "../i18n/language";
import { BlueskyForm, GoogleForm, LoginFailed } from "../LoginForms";
import { ReplayChoice } from "../ReplayChoice";
import { NameChoice } from "../SeenAs";
import { useMe } from "../use-account";
import { useProfiles } from "../use-profiles";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const BUTTON =
  "shrink-0 cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800";

const ROW = "mt-2 flex items-center justify-between gap-4";

/**
 * The visitor's settings, at /settings: the ones this browser keeps, then what
 * others see of them, then their account.
 */
export default function Settings() {
  const t = useText();
  return (
    <main className="mx-auto max-w-md space-y-10 px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.common.settings}</h1>
      <LanguageSetting />
      <AppearanceSetting />
      <NameSetting />
      <ReplaySetting />
      <Account />
    </main>
  );
}

/** The language of the pages, which every page's header switches too. */
function LanguageSetting() {
  const t = useText();
  return (
    <Choice
      name="language"
      legend={t.common.language}
      options={LANGUAGES}
      labels={LANGUAGE_NAMES}
      picked={useLanguage()}
      onPick={pickLanguage}
      note={t.settings.languageNote}
    />
  );
}

/** Light pages, dark ones, or whichever the visitor's system is. */
function AppearanceSetting() {
  const t = useText();
  return (
    <Choice
      name="appearance"
      legend={t.settings.appearance}
      options={APPEARANCES}
      labels={t.settings.appearances}
      picked={useAppearance()}
      onPick={pickAppearance}
      note={t.settings.appearanceNote}
    />
  );
}

/** A setting that is one of a few `options`, side by side. */
function Choice<T extends string>({
  name,
  legend,
  options,
  labels,
  picked,
  onPick,
  note,
}: {
  name: string;
  legend: string;
  options: readonly T[];
  labels: Record<T, string>;
  picked: T;
  onPick: (option: T) => void;
  note: string;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      {/* Columns of the same width, but for a label that needs more. */}
      <div className="mt-3 grid auto-cols-[minmax(max-content,1fr)] grid-flow-col gap-1 rounded-lg bg-gray-100 p-1 text-sm font-medium dark:bg-slate-800">
        {options.map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-md px-3 py-1.5 text-center text-gray-600 hover:text-gray-900 has-checked:bg-white has-checked:text-gray-900 has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand-500 dark:text-slate-400 dark:hover:text-white dark:has-checked:bg-slate-600 dark:has-checked:text-white"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === picked}
              onChange={() => onPick(option)}
              className="sr-only"
            />
            {labels[option]}
          </label>
        ))}
      </div>
      <p className={`mt-2 ${NOTE}`}>{note}</p>
    </fieldset>
  );
}

/**
 * How others see a visitor who logged in: by their name and icon on Bluesky, or
 * as Anonymous (docs/design.md, 6.7). Google gives the site no name to show.
 */
function NameSetting() {
  const t = useText();
  const state = useMe();
  const me = state.status === "ok" ? state.me : null;
  const account = me && blueskyAccount(me);
  const profiles = useProfiles(account === null ? [] : [account.subject]);

  if (me === null || !isLoggedIn(me)) return null;
  const heading = (
    <h2 id="seen-as" className="mb-3 font-semibold">
      {t.settings.seenAs}
    </h2>
  );
  if (account === null) {
    return (
      <section aria-labelledby="seen-as">
        {heading}
        <p className={NOTE}>
          {t.names.seenAs(t.names.anonymous)}
          {t.common.sentenceGap}
          {t.settings.noName(
            <a href="#account" className={LINK}>
              {t.settings.addBluesky}
            </a>,
          )}
        </p>
      </section>
    );
  }
  const { handle } = look(account, profiles);
  return (
    <section aria-labelledby="seen-as">
      {heading}
      <NameChoice me={me} markId={me.uid} picked={me.showName === true} />
      <p className={`mt-2 ${NOTE}`}>
        {handle === null ? t.settings.noHandle : t.settings.seenAsNote}
        {profiles.get(account.subject)?.loggedInOnly &&
          t.common.sentenceGap + t.settings.loggedInOnly}
      </p>
    </section>
  );
}

/**
 * Who can watch the visitor's replays, whether or not they logged in
 * (docs/design.md, 6.7).
 */
function ReplaySetting() {
  const t = useText();
  const state = useMe();
  if (state.status !== "ok") return null;
  return (
    <section aria-labelledby="replays">
      <h2 id="replays" className="mb-3 font-semibold">
        {t.settings.replays}
      </h2>
      <ReplayChoice picked={state.me.showReplays === true} />
      <p className={`mt-2 ${NOTE}`}>
        {t.replays.about}
        {t.common.sentenceGap}
        {t.settings.replaysNote}
      </p>
    </section>
  );
}

/**
 * How the visitor can log in, with a button to log out and a way to add another
 * login, or a link to log in. Shows nothing until the Worker has said who they
 * are.
 */
function Account() {
  const t = useText();
  const state = useMe();

  // The browser looks for the part that an address names while the page loads,
  // which is before this one is there.
  const loading = state.status === "loading";
  useEffect(() => {
    if (!loading && window.location.hash === "#account") {
      document.getElementById("account")?.scrollIntoView();
    }
  }, [loading]);

  if (loading) return null;
  const me = state.status === "ok" && isLoggedIn(state.me) ? state.me : null;

  return (
    <section aria-labelledby="account">
      <h2 id="account" className="font-semibold">
        {t.settings.account}
      </h2>
      {me === null ? (
        <div className={ROW}>
          <p className={NOTE}>{t.settings.loggedOut}</p>
          <a href={loginPath("/settings")} className={BUTTON}>
            {t.common.logIn}
          </a>
        </div>
      ) : (
        <>
          <LoggedIn me={me} />
          <AddLogin me={me} />
        </>
      )}
    </section>
  );
}

/** What the visitor can log in with, and a button to log out. */
function LoggedIn({ me }: { me: Me }) {
  const t = useText();
  const [logOutFailed, setLogOutFailed] = useState(false);
  return (
    <>
      <div className={ROW}>
        <p className={`min-w-0 break-words ${NOTE}`}>
          {t.settings.loggedIn(accountName(me), hasGoogleAccount(me))}
        </p>
        <button
          type="button"
          onClick={() => {
            setLogOutFailed(false);
            logOut().then(
              () => window.location.reload(),
              () => setLogOutFailed(true),
            );
          }}
          className={BUTTON}
        >
          {t.settings.logOut}
        </button>
      </div>
      {logOutFailed && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {t.settings.logOutFailed}
        </p>
      )}
    </>
  );
}

/**
 * A form for the login that the visitor lacks, to add it to those they have
 * (docs/design.md, 4.4). The Worker sends the browser back here, with
 * `?error=…` if that didn't work.
 */
function AddLogin({ me }: { me: Me }) {
  const t = useText();
  const hasGoogle = hasGoogleAccount(me);
  if (hasGoogle && blueskyAccount(me) !== null) return null;
  const { error, handle } = parseLoginSearch(window.location.search);
  return (
    <div className="mt-6 space-y-3">
      {error !== null && <LoginFailed error={error} />}
      <p className={NOTE}>
        {hasGoogle ? t.settings.addBlueskyNote : t.settings.addGoogleNote}
      </p>
      {hasGoogle ? <BlueskyForm handle={handle} /> : <GoogleForm />}
    </div>
  );
}
