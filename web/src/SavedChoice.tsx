import { useState, type ReactNode } from "react";
import { useText } from "./i18n/language";

const CARD =
  "flex max-w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium disabled:cursor-default disabled:opacity-60";
const PLAIN =
  "border-gray-300 hover:border-gray-400 hover:bg-gray-50 dark:border-slate-600 dark:hover:border-slate-500 dark:hover:bg-slate-700/50";
const PICKED =
  "border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-950";

/**
 * A choice about what others see of the visitor, as one button for each answer
 * (docs/design.md, 6.7). Picking one saves it with `save`. `picked` is the
 * answer that holds now, for a page that shows it.
 */
export default function SavedChoice({
  answers,
  picked,
  save,
}: {
  answers: readonly { value: boolean; label: ReactNode }[];
  picked?: boolean;
  save: (value: boolean) => Promise<void>;
}) {
  const t = useText();
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {answers.map(({ value, label }) => (
          <button
            key={String(value)}
            type="button"
            disabled={status === "saving"}
            aria-pressed={picked === undefined ? undefined : picked === value}
            onClick={() => {
              setStatus("saving");
              save(value).then(
                () => setStatus("idle"),
                () => setStatus("failed"),
              );
            }}
            className={`${CARD} ${picked === value ? PICKED : PLAIN}`}
          >
            {label}
          </button>
        ))}
      </div>
      {status === "failed" && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
          {t.names.saveFailed}
        </p>
      )}
    </>
  );
}
