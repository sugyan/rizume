import { useText } from "../i18n/language";

/** The days on which the texts last changed, in every language at once. */
const UPDATED = { privacy: "2026-12-31", terms: "2026-12-31" };

/** How the plain HTML of the texts looks. */
const TEXT = [
  "leading-relaxed [&_:is(p,ul)]:mt-3",
  "[&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold",
  "[&_h3]:mt-5 [&_h3]:font-semibold",
  "[&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_li]:[word-break:auto-phrase]",
  "[&_a]:text-blue-600 [&_a]:underline [&_a]:hover:text-blue-800",
  "dark:[&_a]:text-blue-400 dark:[&_a]:hover:text-blue-300",
].join(" ");

/**
 * The privacy policy, at /privacy, or the terms of use, at /terms
 * (docs/design.md, 3.6).
 */
export default function Policy({ name }: { name: "privacy" | "terms" }) {
  const t = useText();
  const { heading, body } = t.policies[name];
  return (
    <main className="mx-auto max-w-2xl px-5 pt-10 pb-16">
      <h1 className="text-3xl font-bold">{heading}</h1>
      <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
        {t.policies.updated(UPDATED[name])}
      </p>
      <div className={`mt-6 ${TEXT}`}>{body}</div>
    </main>
  );
}
