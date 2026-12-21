import { useState } from "react";
import { accountName, logOut, loginPath } from "./account";
import { useMe } from "./use-account";

/** A link in the header. */
const NAV =
  "font-medium text-gray-700 hover:text-gray-950 hover:underline dark:text-slate-300 dark:hover:text-white";

/** The path and query string of the page as it is now. */
function here(): string {
  return window.location.pathname + window.location.search;
}

/** The link to the visitor's records, beside their account. */
function RecordsLink() {
  return (
    <a href="/me" className={`shrink-0 ${NAV}`}>
      Records
    </a>
  );
}

/**
 * The visitor's account, at the top of each page: a link to their records,
 * and a link to log in or the account's name and a button to log out. Shows
 * nothing until the Worker has said who the visitor is.
 */
export default function AccountStatus() {
  const state = useMe();
  const [logOutFailed, setLogOutFailed] = useState(false);

  if (state.status === "loading") return null;
  const name = state.status === "ok" ? accountName(state.me) : null;

  if (name === null) {
    return (
      <div className="flex items-center gap-4 text-sm">
        <RecordsLink />
        <a
          href={loginPath(here())}
          // Free play changes the query string as the player goes, so read
          // where to come back to at the click.
          onClick={(event) => {
            event.currentTarget.href = loginPath(here());
          }}
          className="rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-800 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-slate-800"
        >
          Log in
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-4 text-sm">
      <RecordsLink />
      <span className="truncate text-gray-600 dark:text-slate-400" title={name}>
        {name}
      </span>
      {logOutFailed && (
        <span className="shrink-0 text-red-700 dark:text-red-400">
          Couldn't log out
        </span>
      )}
      <button
        type="button"
        onClick={() => {
          setLogOutFailed(false);
          logOut().then(
            () => window.location.reload(),
            () => setLogOutFailed(true),
          );
        }}
        className={`shrink-0 cursor-pointer ${NAV}`}
      >
        Log out
      </button>
    </div>
  );
}
