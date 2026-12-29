import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { MadeOf } from "../../shared/Frame";
import {
  Choice,
  DifficultyChoice,
  GenerateForm,
  Notice,
  PresetChoice,
  SizeChoice,
} from "../../shared/GenerateForm";
import { useGenerator } from "../../shared/use-generator";
import { useViewFocus } from "../../shared/use-view-focus";
import {
  PRESETS,
  presetOf,
  requestFor,
  settingsFor,
  settingsOf,
  settle,
  type Settings,
} from "../app/options";
import { engineErrorCode } from "../engine/errors";
import type {
  Engine,
  EngineInfo,
  GenerateRequest,
  GenerateResult,
  Hand,
  Rules,
} from "../engine/types";
import { defaultMessages, type Messages } from "../messages";
import { handsInPlay } from "../state/rules";
import { handSymbols } from "../symbols/hands";
import type { SymbolSet } from "../symbols/types";
import { classNames } from "./css";
import { HowToPlay } from "./HowToPlay";
import { Player, type PlayerProps } from "./Player";
import { Root, type Theme } from "./root";

/** The properties of `PuzzleApp`. */
export interface PuzzleAppProps {
  /**
   * Where the puzzles and the hints come from. Keep the same one across
   * renders: the app asks another one anew what it offers.
   */
  engine: Engine;
  /**
   * A request to start with instead of the form, for example from a link.
   * It is read when the app is mounted and generated as soon as the engine
   * has said what it offers; later changes are ignored. Where the engine
   * does not offer the request, the nearest one that it offers is generated
   * in its place, with the same seed. To show another request, give the app
   * a new `key`.
   */
  initialRequest?: GenerateRequest | null | undefined;
  /**
   * A puzzle was generated and is on show: for the initial request as well
   * as for the form. The request holds the seed that was used, also when it
   * was drawn at random, so the same request gives the same puzzle again.
   * It is the request that the engine answered, which differs from the
   * initial request where the engine did not offer that one.
   */
  onGenerated?:
    ((request: GenerateRequest, result: GenerateResult) => void) | undefined;
  /**
   * The app went back to its form: "New puzzle" was pressed, or the initial
   * request was cancelled.
   */
  onCleared?: (() => void) | undefined;
  /** Called once each time the puzzle on show becomes solved; see `Player`. */
  onSolved?: PlayerProps["onSolved"];
  /**
   * The name of the puzzle, as the heading over the form and the player. Without
   * it there is none, for a page that has a heading of its own.
   */
  title?: PlayerProps["title"];
  /** Whether the hands of a solved board hop; see `Player`. Default: `true`. */
  celebrate?: PlayerProps["celebrate"];
  /** How the hands are drawn and named. Default: `handSymbols`. */
  symbols?: SymbolSet | undefined;
  /** The strings of the user interface. Default: `defaultMessages`. */
  messages?: Messages | undefined;
  /** Default: `auto`. */
  theme?: Theme | undefined;
  /** An additional class for the outer element of the app. */
  className?: string | undefined;
}

/** What the engine offers, once it has said so. */
type Offer =
  | { status: "loading" }
  | { status: "ready"; info: EngineInfo }
  | { status: "failed" };

/** What the engine is asked for. */
interface Asked {
  settings: Settings;
  /** `null` is one drawn at random. */
  seed: string | null;
  /**
   * Where the request comes from: a link, the form or "Next puzzle". Only a link
   * may ask for something that is not offered.
   */
  from: "link" | "form" | "next";
}

/** The puzzle on show. */
interface Shown {
  request: GenerateRequest;
  result: GenerateResult;
}

/** Why no puzzle came, in words. */
function problemText(
  { request: { settings, seed }, error }: { request: Asked; error: unknown },
  { form, difficulty: names }: Messages,
): string {
  const { difficulty } = settings;
  return difficulty && engineErrorCode(error) === "target-not-reached"
    ? form.notFound(names[difficulty], seed)
    : form.failed;
}

/** The hands of a game side by side, in the colour of the text around them. */
function HandRow({ hands, symbols }: { hands: Hand[]; symbols: SymbolSet }) {
  return (
    <span className="guchopa-app-hands" aria-hidden="true">
      {hands.map((hand) => (
        <span key={hand}>{symbols.hands[hand].render()}</span>
      ))}
    </span>
  );
}

/**
 * A whole puzzle app around an engine: a form that asks for a puzzle, the
 * player for the puzzle that the engine generates, and under it the settings
 * and the seed that give this puzzle again.
 *
 * The form is built from `engine.info()`: it offers the sizes, clue styles
 * and difficulties that the engine lists, recommends only puzzles that are among
 * them, and has the choice between games when there is more than one. An empty
 * seed field asks `engine.randomSeed()` for a seed. An initial request is held
 * to the same list: what the engine does not offer gives way to the nearest
 * thing that it offers.
 *
 * The player of a three-hand puzzle starts with automatic candidates when they
 * were on at the end of the one before.
 *
 * The app never touches the address bar or any storage. A host that wants
 * links to puzzles passes `initialRequest` and listens to `onGenerated` and
 * `onCleared`.
 */
export function PuzzleApp({
  engine,
  initialRequest,
  onGenerated,
  onCleared,
  onSolved,
  title,
  celebrate,
  symbols = handSymbols,
  messages = defaultMessages,
  theme,
  className,
}: PuzzleAppProps) {
  const [offer, setOffer] = useState<Offer>({ status: "loading" });
  /** How often the engine was asked again what it offers. */
  const [retries, setRetries] = useState(0);
  const [wanted, setWanted] = useState<Partial<Settings>>(() =>
    initialRequest == null ? {} : settingsOf(initialRequest),
  );
  const [shown, setShown] = useState<Shown | null>(null);
  const [helping, setHelping] = useState(false);
  /** Whether the next puzzle with three hands starts with automatic candidates: as the last one ended. */
  const [autoCandidates, setAutoCandidates] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const takeFocusAlong = useViewFocus(root, shown, helping);

  /** Gives the screen back to the form, if a puzzle has it. */
  const leave = () => {
    if (shown === null) return;
    takeFocusAlong();
    setShown(null);
    onCleared?.();
  };

  const generator = useGenerator<Asked, Shown>({
    first: initialRequest && {
      settings: settingsOf(initialRequest),
      seed: initialRequest.seed,
      from: "link",
    },
    generate: async ({ settings: wanted, seed, from }, signal) => {
      const settings =
        from === "link"
          ? settle(await engine.info(), wanted)?.settings
          : wanted;
      signal.throwIfAborted();
      if (!settings) throw new Error("The engine offers no puzzles.");
      const request = requestFor(settings, seed ?? engine.randomSeed());
      return { request, result: await engine.generate(request, { signal }) };
    },
    onGenerated: (made) => {
      takeFocusAlong();
      setShown(made);
      setWanted(settingsOf(made.request));
      onGenerated?.(made.request, made.result);
    },
    // "Next puzzle" leaves the solved puzzle on the screen, since the next one
    // mostly comes at once. When it does not, or fails, the form is there for it.
    onSlow: leave,
    onFailed: leave,
  });

  useEffect(() => {
    let dropped = false;
    // An engine that throws instead of rejecting fails like any other.
    new Promise<EngineInfo>((resolve) => {
      resolve(engine.info());
    }).then(
      (info) => {
        if (!dropped) setOffer({ status: "ready", info });
      },
      () => {
        if (!dropped) setOffer({ status: "failed" });
      },
    );
    return () => {
      dropped = true;
    };
  }, [engine, retries]);

  const settled = useMemo(
    () => (offer.status === "ready" ? settle(offer.info, wanted) : null),
    [offer, wanted],
  );

  const { app } = messages;
  const manyGames = settled !== null && settled.options.games.length > 1;
  const gameName = (hands: Rules["hands"]) =>
    app.gameName(
      handsInPlay({ hands }).map((hand) => symbols.hands[hand].label),
    );
  // The views have keys, so that a button of one never turns into the button of
  // the next one, with another meaning under the same finger.
  let view: ReactNode;
  if (shown !== null) {
    const { request, result } = shown;
    view = (
      <Fragment key="puzzle">
        <Player
          key={result.seed}
          puzzle={result.puzzle}
          solution={result.solution}
          title={title}
          difficulty={result.difficulty}
          engine={engine}
          onNewPuzzle={() => {
            generator.stop();
            leave();
          }}
          onNextPuzzle={() => {
            generator.start({
              settings: settingsOf(request),
              seed: null,
              from: "next",
            });
          }}
          nextPuzzlePending={generator.request !== null}
          onSolved={onSolved}
          celebrate={celebrate}
          autoCandidates={autoCandidates}
          onAutoCandidatesChange={setAutoCandidates}
          symbols={symbols}
          messages={messages}
        />
        <div className="guchopa-app-made-of">
          <MadeOf
            messages={messages}
            choices={[
              ...(manyGames ? [gameName(request.rules.hands)] : []),
              messages.form.sizeName(request.size),
              app.styleName[result.style],
            ]}
            difficulty={
              request.difficulty === undefined
                ? null
                : messages.difficulty[request.difficulty]
            }
            seed={result.seed}
          />
        </div>
      </Fragment>
    );
  } else if (offer.status === "failed") {
    const retry = () => {
      setOffer({ status: "loading" });
      setRetries(retries + 1);
      // The puzzle that the app was to start with has failed as well.
      if (generator.failed) generator.start(generator.failed.request);
      // The button that was pressed goes away.
      root.current?.focus({ preventScroll: true });
    };
    view = (
      <Notice key="failed" alert button={{ label: app.retry, onPress: retry }}>
        {app.infoFailed}
      </Notice>
    );
  } else if (generator.request?.from === "link") {
    const cancel = () => {
      generator.stop();
      root.current?.focus({ preventScroll: true });
      onCleared?.();
    };
    view = (
      <Notice
        key="preparing"
        button={generator.slow && { label: messages.cancel, onPress: cancel }}
      >
        {messages.form.preparing}
      </Notice>
    );
  } else if (offer.status === "loading") {
    view = <Notice key="loading">{app.loading}</Notice>;
  } else if (settled === null) {
    view = (
      <Notice key="nothing" alert>
        {app.nothingOffered}
      </Notice>
    );
  } else {
    const { settings, options } = settled;
    /** The settings below the changed one follow as far as they are still offered. */
    const change = (changed: Partial<Settings>) =>
      setWanted({ ...settings, ...changed });
    const preset = presetOf(settings, options.presets);
    /** A recommended puzzle gives way to that of the same tier in the other game. */
    const changeGame = (hands: Rules["hands"]) => {
      const next = PRESETS[hands].find(({ tier }) => tier === preset?.tier);
      change({ ...(next && settingsFor(next)), hands });
    };
    view = (
      <GenerateForm
        key="form"
        messages={messages}
        generator={generator}
        problem={generator.failed && problemText(generator.failed, messages)}
        onGenerate={(seed) =>
          generator.start({
            settings,
            seed: seed?.toString() ?? null,
            from: "form",
          })
        }
        onShowHowToPlay={() => setHelping(true)}
      >
        {manyGames && (
          <Choice
            legend={app.game}
            options={options.games.map((game) => ({
              value: game,
              label: gameName(game),
              picture: (
                <HandRow
                  hands={handsInPlay({ hands: game })}
                  symbols={symbols}
                />
              ),
            }))}
            value={settings.hands}
            onChange={changeGame}
            columns={2}
          />
        )}
        <PresetChoice
          messages={messages}
          names={messages.difficulty}
          presets={options.presets}
          value={preset}
          onChange={(preset) => change(settingsFor(preset))}
          picked={[
            [
              messages.form.sizeName(settings.size),
              app.styleName[settings.style],
            ],
            settings.difficulty && messages.difficulty[settings.difficulty],
          ]}
        >
          <SizeChoice
            messages={messages}
            sizes={options.sizes}
            value={settings.size}
            onChange={(size) => change({ size })}
          />
          <Choice
            legend={app.style}
            options={options.styles.map((style) => ({
              value: style,
              label: app.styleName[style],
            }))}
            value={settings.style}
            onChange={(style) => change({ style })}
          />
          <DifficultyChoice
            messages={messages}
            names={messages.difficulty}
            difficulties={options.difficulties}
            value={settings.difficulty}
            onChange={(difficulty) => change({ difficulty })}
          />
        </PresetChoice>
      </GenerateForm>
    );
  }

  // The app takes the focus when what had it goes away under it, so it has a name to
  // be announced by: the puzzle on show, or what the app is.
  const label =
    shown === null
      ? app.label
      : app.shownLabel({
          hands: shown.request.rules.hands,
          size: shown.request.size,
          style: shown.result.style,
          difficulty:
            shown.request.difficulty === undefined
              ? null
              : messages.difficulty[shown.request.difficulty],
          seed: shown.result.seed,
        });

  return (
    <Root
      ref={root}
      theme={theme}
      className={classNames("guchopa-app", className)}
      tabIndex={-1}
      role="group"
      aria-label={label}
    >
      {title && shown === null && (
        <h1 className="m-0 mb-4 text-center text-2xl font-bold">{title}</h1>
      )}
      {view}
      {helping && settled !== null && (
        <HowToPlay
          rules={{ hands: settled.settings.hands }}
          symbols={symbols}
          messages={messages}
          onClose={() => {
            setHelping(false);
          }}
        />
      )}
    </Root>
  );
}
