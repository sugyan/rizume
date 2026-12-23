import { useText } from "./i18n/language";
import { LockIcon, PlayIcon } from "./icons";
import SavedChoice from "./SavedChoice";
import { pickShowReplays } from "./use-account";

const NOTE = "text-sm text-gray-600 dark:text-slate-400";

/**
 * Who can watch the visitor's replays (docs/design.md, 6.7). Picking an answer
 * saves it. `picked` is whether others can watch them now, for a page that
 * shows it.
 */
export function ReplayChoice({ picked }: { picked?: boolean }) {
  const t = useText();
  return (
    <SavedChoice
      answers={[
        {
          value: true,
          label: (
            <>
              <PlayIcon className="size-5 shrink-0" />
              {t.replays.everyone}
            </>
          ),
        },
        {
          value: false,
          label: (
            <>
              <LockIcon className="size-5 shrink-0" />
              {t.replays.onlyMe}
            </>
          ),
        },
      ]}
      picked={picked}
      save={pickShowReplays}
    />
  );
}

/** The question for a visitor who hasn't chosen yet. Until then, only they can. */
export function AskReplays() {
  const t = useText();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{t.replays.ask}</legend>
      <ReplayChoice />
      <p className={`mt-2 ${NOTE}`}>
        {t.replays.about}
        {t.common.sentenceGap}
        {t.replays.askNote}
      </p>
    </fieldset>
  );
}
