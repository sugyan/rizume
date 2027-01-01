import { useId, useRef, useState, type ReactNode } from "react";
import { linkButton, plainButton } from "./button";
import type { Difficulty } from "./difficulty";
import { Icon } from "./Icon";
import type { DialogMessages, FormMessages, FrameMessages } from "./messages";
import type { Preset } from "./preset";
import { PressButton } from "./PressButton";
import { parseSeed } from "./seed";
import type { Generator } from "./use-generator";

/** What the form says, out of the messages of a player. */
interface Messages
  extends
    Pick<DialogMessages, "howToPlay" | "cancel">,
    Pick<FrameMessages, "madeOf"> {
  form: FormMessages;
}

interface ChoiceProps<T> {
  legend: string;
  options: readonly {
    value: T;
    label: string;
    /** Stands under the label, in smaller letters. */
    detail?: string;
    /** Shown in place of the label, which then only names the option. */
    picture?: ReactNode;
  }[];
  value: T;
  onChange: (value: T) => void;
  /** How many options stand side by side. */
  columns?: keyof typeof COLUMNS;
}

const COLUMNS = { 2: "grid-cols-2", 3: "grid-cols-3", 5: "grid-cols-5" };

const label =
  "mb-1.5 block p-0 text-sm font-semibold text-gray-600 dark:text-slate-300";

/**
 * One choice of the form, with all its options in sight: radio buttons that look
 * like buttons. They stand in columns, so that the same size is at the same place
 * for every puzzle, however long the labels are in a language.
 */
export function Choice<T extends string | number | null>({
  legend,
  options,
  value,
  onChange,
  columns = 3,
}: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className={label}>{legend}</legend>
      <div className={`grid gap-1.5 ${COLUMNS[columns]}`}>
        {options.map((option) => (
          <label
            key={option.value}
            title={option.picture === undefined ? undefined : option.label}
            className="relative flex min-h-11 items-center justify-center rounded-md border border-gray-400 bg-white px-0.5 text-center text-sm font-medium text-gray-700 has-checked:border-blue-600 has-checked:bg-blue-50 has-checked:font-bold has-checked:text-blue-800 has-checked:ring-1 has-checked:ring-blue-600 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600 not-has-checked:hover:bg-gray-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:has-checked:border-blue-400 dark:has-checked:bg-blue-950 dark:has-checked:text-blue-100 dark:has-checked:ring-blue-400 dark:has-focus-visible:outline-blue-400 dark:not-has-checked:hover:bg-slate-700"
          >
            {/* It lies over the label and its border, unseen, and is what a
                finger hits. */}
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="absolute -top-px -left-px m-0 size-[calc(100%+2px)] cursor-pointer touch-manipulation opacity-0"
            />
            {option.picture === undefined ? (
              option.detail === undefined ? (
                option.label
              ) : (
                <span className="min-w-0 py-1.5 wrap-anywhere">
                  <span className="font-bold @max-[19rem]:text-xs @max-[17rem]:text-[0.6875rem]">
                    {option.label}
                  </span>{" "}
                  <span className="block text-xs font-normal @max-[17rem]:text-[0.6875rem]">
                    {option.detail}
                  </span>
                </span>
              )
            ) : (
              <>
                <span className="sr-only">{option.label}</span>
                {option.picture}
              </>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface PresetChoiceProps {
  messages: Messages;
  names: Record<Difficulty, string>;
  /** Where there are none, everything is chosen by itself. */
  presets: readonly Preset[];
  /** The one that is picked, if what is picked is one of them. */
  value: Preset | undefined;
  onChange: (preset: Preset) => void;
  /** The names of what is picked, as for `madeOf`. */
  picked: Parameters<FrameMessages["madeOf"]>;
  /** The choices of everything by itself. */
  children: ReactNode;
}

/**
 * The first choice of every form: a puzzle that the genre recommends, with its size
 * and its difficulty in one. The choice of everything by itself is behind a button
 * under it. It is open from the start where something else is picked, and says what
 * that is while it is closed, so that the form always shows what it asks for.
 */
export function PresetChoice({
  messages: { form, madeOf },
  names,
  presets,
  value,
  onChange,
  picked,
  children,
}: PresetChoiceProps) {
  const [open, setOpen] = useState(value === undefined);
  if (presets.length === 0) return children;
  return (
    <>
      <div className="@container -mb-2">
        <Choice
          legend={form.recommended}
          options={presets.map(({ tier, size, difficulty }, index) => ({
            value: index,
            label: form.tiers[tier],
            detail: madeOf([form.sizeName(size)], names[difficulty]),
          }))}
          value={presets.findIndex((preset) => preset === value)}
          onChange={(index) => onChange(presets[index])}
        />
        <button
          type="button"
          aria-expanded={open}
          className="block w-full cursor-pointer touch-manipulation border-0 bg-transparent px-2 py-3 text-center text-sm font-semibold text-blue-600 select-none hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          onClick={() => setOpen(!open)}
        >
          <span className="flex items-center justify-center gap-1">
            {form.ownChoice}
            <Icon size="size-4">
              <path d={open ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
            </Icon>
          </span>
          {!open && value === undefined && (
            <span className="block font-normal text-gray-900 dark:text-slate-100">
              {madeOf(...picked)}
            </span>
          )}
        </button>
      </div>
      {open && children}
    </>
  );
}

/** The choice of a board size, which is the first one of those that `PresetChoice` opens. */
export function SizeChoice({
  messages: { form },
  sizes,
  value,
  onChange,
}: {
  messages: Messages;
  sizes: readonly number[];
  value: number;
  onChange: (size: number) => void;
}) {
  return (
    <Choice
      legend={form.size}
      options={sizes.map((n) => ({ value: n, label: form.sizeName(n) }))}
      value={value}
      onChange={onChange}
      columns={5}
    />
  );
}

/** The choice of a difficulty, which is the last one of them. `null` is any. */
export function DifficultyChoice({
  messages: { form },
  names,
  difficulties,
  value,
  onChange,
}: {
  messages: Messages;
  names: Record<Difficulty, string>;
  difficulties: readonly Difficulty[];
  value: Difficulty | null;
  onChange: (difficulty: Difficulty | null) => void;
}) {
  return (
    <Choice<Difficulty | null>
      legend={form.difficulty}
      options={[
        { value: null, label: form.anyDifficulty },
        ...difficulties.map((difficulty) => ({
          value: difficulty,
          label: names[difficulty],
        })),
      ]}
      value={value}
      onChange={onChange}
    />
  );
}

interface GenerateFormProps {
  messages: Messages;
  generator: Pick<Generator<unknown>, "request" | "slow" | "stop">;
  /** What went wrong with the last request, in words. */
  problem: string | null;
  /** Asks for a puzzle, with a seed drawn at random where there is none. */
  onGenerate: (seed: bigint | null) => void;
  /**
   * For a host that has puzzles already: a button that gives one of them comes
   * first, and the one that generates a puzzle second.
   */
  ready?: {
    /** What the button says. */
    label: string;
    /** Stands under the two, and tells them apart. */
    note: string;
    /** Called unless there is a seed, which names a puzzle to generate. */
    onPlay: () => void;
  };
  onShowHowToPlay: () => void;
  /**
   * The choices: `PresetChoice`, and in it `SizeChoice`, those of the genre's own and
   * `DifficultyChoice`.
   */
  children: ReactNode;
}

/**
 * The form that asks for a new puzzle, which looks and works the same for every
 * genre.
 *
 * It stays usable while the engine works: a change to it gives up the request,
 * which is for a puzzle that nobody asks for any more. What goes wrong takes the
 * place of the text under the seed, so that the button stays where it is.
 */
export function GenerateForm({
  messages: { form, howToPlay, cancel },
  generator: { request, slow, stop },
  problem,
  onGenerate,
  ready,
  onShowHowToPlay,
  children,
}: GenerateFormProps) {
  const id = useId();
  const [seed, setSeed] = useState("");
  const [seedInvalid, setSeedInvalid] = useState(false);
  const seedRef = useRef<HTMLInputElement>(null);
  /** Which button was pressed last. */
  const [pressed, setPressed] = useState<"play" | "generate">("generate");
  const busy = request !== null;
  const wrong = seedInvalid ? form.seedInvalid : problem;

  const submit = (button: typeof pressed) => {
    if (busy) return;
    setPressed(button);
    const asked = seed.trim() === "" ? null : parseSeed(seed);
    if (asked === null && seed.trim() !== "") {
      setSeedInvalid(true);
      seedRef.current?.focus();
    } else if (ready && button === "play" && asked === null) {
      ready.onPlay();
    } else {
      onGenerate(asked);
    }
  };

  /** What a button has while the request that it made goes on. */
  const waiting = (button: typeof pressed) =>
    busy && pressed === button && { slow, label: form.generating };
  return (
    <form
      aria-labelledby={`${id}-title`}
      noValidate
      // Nothing is sent, and a page in a frame may not even have this event.
      onSubmit={(event) => event.preventDefault()}
      onChange={stop}
      className="mx-auto grid w-full max-w-md gap-4 rounded-xl border border-gray-300 bg-white p-4 text-gray-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
    >
      {/* No higher than the heading, though the button beside it is. */}
      <div className="-my-2 -mr-2 flex items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="m-0 text-lg font-bold">
          {form.title}
        </h2>
        <PressButton className={linkButton} onPress={onShowHowToPlay}>
          {howToPlay}
        </PressButton>
      </div>
      {children}
      <div>
        <label htmlFor={`${id}-seed`} className={label}>
          {form.seed}
        </label>
        <input
          ref={seedRef}
          id={`${id}-seed`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          placeholder={form.seedRandom}
          value={seed}
          aria-invalid={seedInvalid || undefined}
          aria-describedby={`${id}-note`}
          onChange={(event) => {
            setSeed(event.target.value);
            setSeedInvalid(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            submit(ready ? "play" : "generate");
          }}
          className="m-0 block min-h-11 w-full appearance-none rounded-md border border-gray-400 bg-white px-3 text-base text-gray-900 tabular-nums placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 aria-invalid:border-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus-visible:outline-blue-400 dark:aria-invalid:border-red-400"
        />
        {/* It keeps the room of two lines. What is wrong is announced, since it
            is new to the page, also while the focus stays in the field. */}
        <div id={`${id}-note`} className="mt-1.5 min-h-9 text-xs leading-4.5">
          {wrong === null ? (
            <p className="m-0 text-gray-600 dark:text-slate-400">
              {form.seedHelp}
            </p>
          ) : (
            <p
              key={wrong}
              role="alert"
              className="m-0 font-semibold text-red-700 dark:text-red-400"
            >
              {wrong}
            </p>
          )}
        </div>
      </div>
      <div className="grid gap-2">
        {ready && (
          <SubmitButton
            label={ready.label}
            first
            busy={busy}
            waiting={waiting("play")}
            cancel={cancel}
            onCancel={stop}
            onPress={() => submit("play")}
          />
        )}
        <SubmitButton
          label={form.generate}
          first={!ready}
          busy={busy}
          waiting={waiting("generate")}
          cancel={cancel}
          onCancel={stop}
          onPress={() => submit("generate")}
        />
        {ready && (
          <p className="m-0 text-xs leading-4.5 text-gray-600 dark:text-slate-400">
            {ready.note}
          </p>
        )}
        {/* Always there, so that a text that comes into it is announced. */}
        <p role="status" className="sr-only">
          {slow && form.generating}
        </p>
      </div>
    </form>
  );
}

/** A button that asks for a puzzle, and beside it the way out while that takes long. */
function SubmitButton({
  label,
  first,
  busy,
  waiting,
  cancel,
  onCancel,
  onPress,
}: {
  label: string;
  /** Whether it is the form's first choice. */
  first: boolean;
  /** Whether the engine works, for this button or another one. */
  busy: boolean;
  /** Its label while the engine works for it, and whether that takes long. */
  waiting: { label: string; slow: boolean } | false;
  /** What the way out says. */
  cancel: string;
  onCancel: () => void;
  onPress: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex gap-2">
      <PressButton
        ref={ref}
        aria-disabled={busy || undefined}
        aria-busy={waiting !== false || undefined}
        className={
          "min-h-12 flex-1 cursor-pointer touch-manipulation rounded-md border px-4 text-base font-semibold select-none aria-disabled:cursor-progress aria-disabled:opacity-60 " +
          (first
            ? "border-transparent bg-blue-600 text-white not-aria-disabled:hover:bg-blue-700"
            : "border-gray-400 bg-white text-gray-900 not-aria-disabled:hover:bg-gray-200 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:not-aria-disabled:hover:bg-slate-700")
        }
        onPress={onPress}
      >
        {waiting ? waiting.label : label}
      </PressButton>
      {waiting && waiting.slow && (
        <PressButton
          className={plainButton}
          onPress={() => {
            onCancel();
            // This button goes away, and the focus with it.
            ref.current?.focus({ preventScroll: true });
          }}
        >
          {cancel}
        </PressButton>
      )}
    </div>
  );
}

/**
 * Stands in the place of the form, for example while the puzzle that a link names
 * is in the making. An `alert` is something that went wrong.
 */
export function Notice({
  children,
  alert = false,
  button,
}: {
  children: ReactNode;
  alert?: boolean;
  button?: { label: string; onPress: () => void } | false;
}) {
  return (
    <div className="my-12 grid justify-items-center gap-3 text-center text-gray-600 dark:text-slate-400">
      <p role={alert ? "alert" : "status"} className="m-0">
        {children}
      </p>
      {/* As high as a button from the start, so that one that comes later moves
          nothing. */}
      <div className="min-h-11">
        {button && (
          <PressButton className={plainButton} onPress={button.onPress}>
            {button.label}
          </PressButton>
        )}
      </div>
    </div>
  );
}
