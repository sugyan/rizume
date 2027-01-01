import { accountName, isLoggedIn, loginPath } from "./account";
import { useText } from "./i18n/language";
import { GearIcon } from "./icons";
import { useMe } from "./use-account";

/** A link in the header. */
const NAV =
  "shrink-0 font-medium text-gray-700 hover:text-gray-950 hover:underline dark:text-slate-300 dark:hover:text-white";

/** The path and query string of the page as it is now. */
function here(): string {
  return window.location.pathname + window.location.search;
}

/**
 * The visitor's account, at the top of each page: links to their records and
 * settings, and the account's name or a link to log in. An account without a
 * name says only that it is there. Shows nothing until the Worker has said who
 * the visitor is.
 */
export default function AccountStatus() {
  const t = useText();
  const state = useMe();

  if (state.status === "loading") return null;
  const name =
    state.status === "ok" && isLoggedIn(state.me)
      ? (accountName(state.me) ?? t.common.loggedIn)
      : null;

  return (
    <div className="flex min-w-0 items-center gap-3 text-sm sm:gap-4">
      <a href="/me" className={NAV}>
        {t.common.records}
      </a>
      {/* A gear on a phone, which has no room for the word. The padding makes
          it easier to tap. */}
      <a href="/settings" className={`-m-2 p-2 ${NAV}`}>
        <GearIcon className="size-5 sm:hidden" />
        <span className="max-sm:sr-only">{t.common.settings}</span>
      </a>
      {name === null ? (
        <a
          href={loginPath(here())}
          // Free play changes the query string as the player goes, so read
          // where to come back to at the click.
          onClick={(event) => {
            event.currentTarget.href = loginPath(here());
          }}
          className="shrink-0 rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800"
        >
          {t.common.logIn}
        </a>
      ) : (
        <span
          className="truncate text-gray-600 dark:text-slate-400"
          title={name}
        >
          {name}
        </span>
      )}
    </div>
  );
}
