import { useText } from "../i18n/language";

/** Shown for any path the site has no page for. */
export default function NotFound() {
  const t = useText();
  return (
    <main className="mx-auto max-w-md px-5 pt-16 text-center">
      <h1 className="text-2xl font-bold">{t.notFound.heading}</h1>
      <p className="mt-3">
        <a
          href="/"
          className="text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
        >
          {t.notFound.home}
        </a>
      </p>
    </main>
  );
}
