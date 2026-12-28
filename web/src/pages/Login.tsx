import { parseLoginSearch } from "../account";
import { useText } from "../i18n/language";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * The login page, at /login: asks for a Bluesky handle and starts the login
 * at /oauth/login. The Worker sends the browser back here, with `?error=…`,
 * when a login doesn't finish.
 */
export default function Login() {
  const t = useText();
  const { error, handle, returnTo } = parseLoginSearch(window.location.search);

  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.common.logIn}</h1>
      <p className={`mt-2 ${NOTE}`}>{t.login.intro}</p>

      {error !== null && (
        <p
          role="alert"
          className="mt-6 rounded-lg border border-red-300 bg-red-50 p-3 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
        >
          {t.login.errors[error]}
        </p>
      )}

      <form method="get" action="/oauth/login" className="mt-6">
        <label htmlFor="handle" className="block font-semibold">
          {t.login.handle}
        </label>
        <input
          id="handle"
          name="handle"
          type="text"
          defaultValue={handle}
          placeholder="alice.bsky.social"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="handle-hint"
          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800"
        />
        <p id="handle-hint" className={`mt-1 ${NOTE}`}>
          {t.login.handleHint}
        </p>
        {returnTo !== "/" && (
          <input type="hidden" name="returnTo" value={returnTo} />
        )}
        <button
          type="submit"
          className="mt-4 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
        >
          {t.login.submit}
        </button>
        <p className={`mt-3 ${NOTE}`}>
          {t.login.agree(
            <a href="/terms" className={LINK}>
              {t.login.terms}
            </a>,
            <a href="/privacy" className={LINK}>
              {t.login.privacy}
            </a>,
          )}
        </p>
      </form>

      <p className="mt-8 text-sm">
        <a href={returnTo} className={LINK}>
          {t.login.back}
        </a>
      </p>
    </main>
  );
}
