import {
  LANGUAGE_NAMES,
  LANGUAGES,
  pickLanguage,
  useLanguage,
  useText,
} from "./i18n/language";
import { GlobeIcon } from "./icons";

/**
 * The language of the pages, at the top of each: a globe on a phone, with the
 * language's name beside it on a wider screen. The list itself is the
 * browser's own, over them and unseen until it opens.
 */
export default function LanguageSwitch() {
  const t = useText();
  const language = useLanguage();
  return (
    <span className="relative -m-2 flex shrink-0 items-center gap-1.5 rounded-lg p-2 text-sm font-medium text-gray-700 hover:text-gray-950 has-focus-visible:outline-2 has-focus-visible:outline-brand-500 dark:text-slate-300 dark:hover:text-white">
      <GlobeIcon className="size-5" />
      <span aria-hidden="true" className="max-sm:hidden">
        {LANGUAGE_NAMES[language]}
      </span>
      <select
        aria-label={t.common.language}
        value={language}
        onChange={(event) => {
          const picked = LANGUAGES.find((l) => l === event.target.value);
          if (picked) pickLanguage(picked);
        }}
        // Safari on an iPhone zooms in on a field with smaller text.
        className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
      >
        {LANGUAGES.map((language) => (
          <option key={language} value={language} lang={language}>
            {LANGUAGE_NAMES[language]}
          </option>
        ))}
      </select>
    </span>
  );
}
