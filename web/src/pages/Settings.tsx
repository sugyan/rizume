import { useState } from "react";
import { accountName, blueskyAccount, logOut, loginPath } from "../account";
import { APPEARANCES, pickAppearance, useAppearance } from "../appearance";
import { look } from "../bluesky";
import { useText } from "../i18n/language";
import { ReplayChoice } from "../ReplayChoice";
import { NameChoice } from "../SeenAs";
import { useMe } from "../use-account";
import { useProfiles } from "../use-profiles";

const NOTE = "text-sm text-gray-600 dark:text-slate-400";
const BUTTON =
  "shrink-0 cursor-pointer rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800";

/**
 * The visitor's settings, at /settings: the ones this browser keeps, then what
 * others see of them, then their account.
 */
export default function Settings() {
  const t = useText();
  return (
    <main className="mx-auto max-w-md space-y-10 px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.common.settings}</h1>
      <AppearanceSetting />
      <NameSetting />
      <ReplaySetting />
      <Account />
    </main>
  );
}

/** Light pages, dark ones, or whichever the visitor's system is. */
function AppearanceSetting() {
  const t = useText();
  const picked = useAppearance();
  return (
    <fieldset>
      <legend className="font-semibold">{t.settings.appearance}</legend>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-gray-100 p-1 text-sm font-medium dark:bg-slate-800">
        {APPEARANCES.map((appearance) => (
          <label
            key={appearance}
            className="cursor-pointer rounded-md px-3 py-1.5 text-center text-gray-600 hover:text-gray-900 has-checked:bg-white has-checked:text-gray-900 has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand-500 dark:text-slate-400 dark:hover:text-white dark:has-checked:bg-slate-600 dark:has-checked:text-white"
          >
            <input
              type="radio"
              name="appearance"
              value={appearance}
              checked={appearance === picked}
              onChange={() => pickAppearance(appearance)}
              className="sr-only"
            />
            {t.settings.appearances[appearance]}
          </label>
        ))}
      </div>
      <p className={`mt-2 ${NOTE}`}>{t.settings.appearanceNote}</p>
    </fieldset>
  );
}

/**
 * How others see a visitor who logged in: by their name and icon, or as
 * Anonymous (docs/design.md, 6.7).
 */
function NameSetting() {
  const t = useText();
  const state = useMe();
  const me = state.status === "ok" ? state.me : null;
  const account = me && blueskyAccount(me);
  const profiles = useProfiles(account === null ? [] : [account.subject]);

  if (me === null || account === null) return null;
  const { handle } = look(account, profiles);
  return (
    <section aria-labelledby="seen-as">
      <h2 id="seen-as" className="mb-3 font-semibold">
        {t.settings.seenAs}
      </h2>
      <NameChoice me={me} markId={me.uid} picked={me.showName === true} />
      <p className={`mt-2 ${NOTE}`}>
        {handle === null ? t.settings.noHandle : t.settings.seenAsNote}
        {profiles.get(account.subject)?.loggedInOnly &&
          ` ${t.settings.loggedInOnly}`}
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
        {t.replays.about} {t.settings.replaysNote}
      </p>
    </section>
  );
}

/**
 * Who the visitor is logged in as, with a button to log out, or a link to log
 * in. Shows nothing until the Worker has said who they are.
 */
function Account() {
  const t = useText();
  const state = useMe();
  const [logOutFailed, setLogOutFailed] = useState(false);

  if (state.status === "loading") return null;
  const name = state.status === "ok" ? accountName(state.me) : null;

  return (
    <section aria-labelledby="account">
      <h2 id="account" className="font-semibold">
        {t.settings.account}
      </h2>
      <div className="mt-2 flex items-center justify-between gap-4">
        {name === null ? (
          <>
            <p className={NOTE}>{t.settings.loggedOut}</p>
            <a href={loginPath("/settings")} className={BUTTON}>
              {t.common.logIn}
            </a>
          </>
        ) : (
          <>
            <p className={`min-w-0 break-words ${NOTE}`}>
              {t.settings.loggedIn(name)}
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
          </>
        )}
      </div>
      {logOutFailed && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {t.settings.logOutFailed}
        </p>
      )}
    </section>
  );
}
