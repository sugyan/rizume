import { parseLoginSearch } from "../account";
import { useText } from "../i18n/language";
import { BlueskyForm, GoogleForm, LoginFailed } from "../LoginForms";

const LINK =
  "text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300";
const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * The login page, at /login, with a form for each provider. The Worker sends
 * the browser back here, with `?error=…`, when a login doesn't finish.
 */
export default function Login() {
  const t = useText();
  const { error, handle, returnTo } = parseLoginSearch(window.location.search);

  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-10">
      <h1 className="text-3xl font-bold">{t.common.logIn}</h1>
      <p className={`mt-2 ${NOTE}`}>{t.login.intro}</p>

      {error !== null && (
        <div className="mt-6">
          <LoginFailed error={error} />
        </div>
      )}

      <div className="mt-6">
        <GoogleForm returnTo={returnTo} />
        <p className={`mt-2 ${NOTE}`}>{t.login.googleNote}</p>
      </div>

      <div className={`my-6 flex items-center gap-3 ${NOTE}`}>
        <span className="h-px grow bg-gray-200 dark:bg-slate-700" />
        {t.login.or}
        <span className="h-px grow bg-gray-200 dark:bg-slate-700" />
      </div>

      <BlueskyForm returnTo={returnTo} handle={handle} />
      <p className={`mt-2 ${NOTE}`}>{t.login.blueskyNote}</p>

      <div className={`mt-8 space-y-3 ${NOTE}`}>
        <p>
          {t.login.agree(
            <a href="/terms" className={LINK}>
              {t.login.terms}
            </a>,
            <a href="/privacy" className={LINK}>
              {t.login.privacy}
            </a>,
          )}
        </p>
        <p>
          {t.login.optional}
          {t.common.sentenceGap}
          <a href={returnTo} className={LINK}>
            {t.login.back}
          </a>
        </p>
      </div>
    </main>
  );
}
