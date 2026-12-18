import { useState } from "react";
import { accountName, logOut, loginPath } from "./account";
import { useMe } from "./use-account";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";

/** The path and query string of the page as it is now. */
function here(): string {
  return window.location.pathname + window.location.search;
}

/** The link to the visitor's records, beside their account. */
function RecordsLink() {
  return (
    <a href="/me" className={`shrink-0 ${LINK}`}>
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
      <div className="flex items-center gap-3 text-sm">
        <RecordsLink />
        <a
          href={loginPath(here())}
          // Free play changes the query string as the player goes, so read
          // where to come back to at the click.
          onClick={(event) => {
            event.currentTarget.href = loginPath(here());
          }}
          className={LINK}
        >
          Log in
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-3 text-sm">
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
        className={`shrink-0 cursor-pointer ${LINK}`}
      >
        Log out
      </button>
    </div>
  );
}
