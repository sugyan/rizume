import type { ReactNode } from "react";
import "@fontsource/google-sans/latin-500.css";
import type { LoginError } from "./account";
import googleG from "./google-g.png";
import { useText } from "./i18n/language";

const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * The button of each provider. The colors are the ones that Google sets for its
 * own, on light pages and on dark ones, and no other login may stand out more
 * than Google's (docs/design.md, 4.6).
 */
const BUTTON =
  "flex min-h-10 w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[#747775] bg-white px-3 text-sm font-medium text-[#1f1f1f] hover:bg-gray-50 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#232324]";

interface Target {
  /**
   * Where to go after logging in. Without it, the form adds the account to the
   * logins of the visitor instead, and comes back to the settings (4.4).
   */
  returnTo?: string;
}

/** A form that starts a login at `path`, one of the Worker's. */
function LoginForm({
  path,
  returnTo,
  children,
}: Target & { path: string; children: ReactNode }) {
  if (returnTo === undefined) {
    return (
      <form method="post" action={`${path}/link`}>
        {children}
      </form>
    );
  }
  return (
    <form method="get" action={`${path}/login`}>
      {returnTo !== "/" && (
        <input type="hidden" name="returnTo" value={returnTo} />
      )}
      {children}
    </form>
  );
}

/**
 * Goes to Google, where the visitor picks an account (4.6). The logo is cut out
 * of Google's pictures of the button, at four times the size. Google's SVG has
 * HTML inside, which browsers may draw differently.
 */
export function GoogleForm({ returnTo }: Target) {
  const t = useText();
  return (
    <LoginForm path="/oauth/google" returnTo={returnTo}>
      <button
        type="submit"
        className={`${BUTTON} font-[family-name:Google_Sans,var(--font-sans)]`}
      >
        <img src={googleG} alt="" className="size-5" />
        {t.login.google}
      </button>
    </LoginForm>
  );
}

/**
 * Asks for a Bluesky handle, and goes to the server that has the account (4.3).
 * `handle` is what the visitor typed last time.
 */
export function BlueskyForm({ returnTo, handle }: Target & { handle: string }) {
  const t = useText();
  return (
    <LoginForm path="/oauth" returnTo={returnTo}>
      <label htmlFor="handle" className="block text-sm font-semibold">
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
      <button type="submit" className={`mt-3 ${BUTTON}`}>
        {t.login.bluesky}
      </button>
    </LoginForm>
  );
}

/** Says why the last login didn't finish. */
export function LoginFailed({ error }: { error: LoginError }) {
  const t = useText();
  return (
    <p
      role="alert"
      className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
    >
      {t.login.errors[error]}
    </p>
  );
}
