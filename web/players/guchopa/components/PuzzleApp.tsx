import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Choice,
  DifficultyChoice,
  GenerateForm,
  Notice,
  SizeChoice,
} from "../../shared/GenerateForm";
import { useGenerator } from "../../shared/use-generator";
import { requestFor, settingsOf, settle, type Settings } from "../app/options";
import { engineErrorCode } from "../engine/errors";
import type {
  Engine,
  EngineInfo,
  GenerateRequest,
  GenerateResult,
  Hand,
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
  /** Whether the hands of a solved board hop; see `Player`. Default: `true`. */
  celebrate?: PlayerProps["celebrate"];
  /** What the player does under the controls of a solved board; see `Player`. Default: `scroll`. */
  completionBanner?: PlayerProps["completionBanner"];
  /** Where the hint panel of the player goes; see `Player`. Default: `below`. */
  hintPlacement?: PlayerProps["hintPlacement"];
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
  /** Where the request comes from. The form asks only for what is offered. */
  from: "link" | "form";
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

/** The text about the seed of a puzzle, with the seed in it as an element that is selected as a whole. */
function SeedText({ text, seed }: { text: string; seed: string }) {
  const at = text.indexOf(seed);
  if (at === -1) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="guchopa-app-seed">{seed}</span>
      {text.slice(at + seed.length)}
    </>
  );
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
 * and difficulties that the engine lists, and the choice between games when
 * there is more than one. An empty seed field asks `engine.randomSeed()` for
 * a seed. An initial request is held to the same list: what the engine does not
 * offer gives way to the nearest thing that it offers.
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
  celebrate,
  completionBanner,
  hintPlacement,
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
  /** The view changed under the focus, which is to move to the app itself. */
  const refocus = useRef(false);

  const generator = useGenerator<Asked, Shown>({
    first: initialRequest && {
      settings: settingsOf(initialRequest),
      seed: initialRequest.seed,
      from: "link",
    },
    generate: async ({ settings: wanted, seed, from }, signal) => {
      const settings =
        from === "form"
          ? wanted
          : settle(await engine.info(), wanted)?.settings;
      signal.throwIfAborted();
      if (!settings) throw new Error("The engine offers no puzzles.");
      const request = requestFor(settings, seed ?? engine.randomSeed());
      return { request, result: await engine.generate(request, { signal }) };
    },
    onGenerated: (made) => {
      // The button that was pressed is about to go away, and the focus with it.
      refocus.current = root.current?.contains(document.activeElement) ?? false;
      setShown(made);
      setWanted(settingsOf(made.request));
      onGenerated?.(made.request, made.result);
    },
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

  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.focus({ preventScroll: true });
  }, [shown]);

  const settled = useMemo(
    () => (offer.status === "ready" ? settle(offer.info, wanted) : null),
    [offer, wanted],
  );

  const { app } = messages;
  // The views have keys, so that a button of one never turns into the button of
  // the next one, with another meaning under the same finger.
  let view: ReactNode;
  if (shown !== null) {
    const { request, result } = shown;
    view = (
      <Fragment key="puzzle">
        <Player
          puzzle={result.puzzle}
          solution={result.solution}
          difficulty={result.difficulty}
          engine={engine}
          hintPlacement={hintPlacement}
          onNewPuzzle={() => {
            refocus.current = true;
            setShown(null);
            onCleared?.();
          }}
          onSolved={onSolved}
          celebrate={celebrate}
          completionBanner={completionBanner}
          autoCandidates={autoCandidates}
          onAutoCandidatesChange={setAutoCandidates}
          symbols={symbols}
          messages={messages}
        />
        <ul className="guchopa-app-summary" aria-label={app.summaryLabel}>
          {app
            .summary({
              hands: request.rules.hands,
              size: request.size,
              style: result.style,
              difficulty:
                request.difficulty === undefined
                  ? null
                  : messages.difficulty[request.difficulty],
            })
            .map((item, index) => (
              <li
                key={index}
                data-separator={index > 0 ? app.summarySeparator : undefined}
              >
                {item}
              </li>
            ))}
          <li data-separator={app.summarySeparator}>
            <SeedText text={app.summarySeed(result.seed)} seed={result.seed} />
          </li>
        </ul>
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
        {options.games.length > 1 && (
          <Choice
            legend={app.game}
            options={options.games.map((game) => {
              const hands = handsInPlay({ hands: game });
              return {
                value: game,
                label: app.gameName(
                  hands.map((hand) => symbols.hands[hand].label),
                ),
                picture: <HandRow hands={hands} symbols={symbols} />,
              };
            })}
            value={settings.hands}
            onChange={(hands) => change({ hands })}
            columns={2}
          />
        )}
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
      </GenerateForm>
    );
  }

  // The app takes the focus when its view changes under it, so it has a
  // name to be announced by: the puzzle on show, or what the app is.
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
