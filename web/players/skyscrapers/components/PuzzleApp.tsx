import { useRef, useState } from "react";
import { MadeOf } from "../../shared/Frame";
import {
  DifficultyChoice,
  GenerateForm,
  Notice,
  PresetChoice,
  SizeChoice,
} from "../../shared/GenerateForm";
import { useGenerator } from "../../shared/use-generator";
import { useViewFocus } from "../../shared/use-view-focus";
import { Player } from "./Player";
import { HowToPlayModal } from "./HowToPlayModal";
import {
  DIFFICULTIES,
  PRESETS,
  PUZZLE_SIZES,
  type Difficulty,
  type GenerateResult,
  type SkyscrapersEngine,
} from "../engine/types";
import { defaultMessages, type Messages } from "../messages/default-messages";

/** A puzzle to generate: grid size, RNG seed, and an optional target difficulty. */
export interface PuzzleRequest {
  n: number;
  seed: bigint;
  difficulty?: Difficulty;
}

export interface PuzzleAppProps {
  /**
   * Engine used for generation and hints, such as `wasmEngine`. Keep the
   * reference stable across renders.
   */
  engine: SkyscrapersEngine;
  /**
   * Puzzle to generate automatically on first render — used by hosts that
   * restore a puzzle from somewhere outside the component (the web app reads
   * it from the URL query string). Only the value present on the first render
   * is read; later changes are ignored.
   */
  initialRequest?: PuzzleRequest | null;
  /**
   * Called after the user generates a puzzle from the form, so the host can
   * record it (the web app writes it back to the URL). Not called for
   * `initialRequest`, whose parameters the host already knows.
   */
  onGenerated?: (
    n: number,
    seed: string,
    difficulty: Difficulty | null,
  ) => void;
  /** Called when the user leaves a puzzle via "New Puzzle". */
  onCleared?: () => void;
  /** Whether a completed board celebrates, as for `<Player>`. */
  celebrate?: boolean;
  /** Called when the user completes a puzzle, as for `<Player>`. */
  onComplete?: () => void;
  /**
   * Every text of the form, the player and How to play. English by default.
   * They can change at any time, during a play as well.
   */
  messages?: Messages;
}

/** What the engine is asked for. */
interface Asked {
  n: number;
  /** `null` is one drawn at random. */
  seed: bigint | null;
  /** `null` is any. */
  difficulty: Difficulty | null;
  /**
   * Where the request comes from: a link, which the host knows already, the form
   * or "Next puzzle".
   */
  from: "link" | "form" | "next";
}

/** The puzzle on the screen. */
interface Game extends GenerateResult {
  seed: string;
  /** The difficulty that was asked for, if any. */
  asked: Difficulty | null;
}

/** Why no puzzle came, in words. */
function problemText(
  { request, error }: { request: Asked; error: unknown },
  t: Messages,
): string {
  const { difficulty, seed } = request;
  const message = error instanceof Error ? error.message : String(error);
  // The engine tried many boards, and none gave the difficulty asked for.
  return difficulty && message.includes("failed to generate puzzle at target")
    ? t.form.notFound(t.difficulties[difficulty], seed?.toString() ?? null)
    : t.form.failed;
}

/**
 * The full single-puzzle app: generation form, `<Player>`, and the How to play
 * modal.
 *
 * What the host does with a puzzle, such as keeping it in the URL, stays there
 * via plain callbacks. A host with nothing to keep in sync can leave every
 * callback out.
 */
export function PuzzleApp({
  engine,
  initialRequest,
  onGenerated,
  onCleared,
  celebrate,
  onComplete,
  messages: t = defaultMessages,
}: PuzzleAppProps) {
  const [size, setSize] = useState<number>(
    PUZZLE_SIZES.find((n) => n === initialRequest?.n) ?? PRESETS[0].size,
  );
  const [difficulty, setDifficulty] = useState<Difficulty | null>(
    initialRequest
      ? (initialRequest.difficulty ?? null)
      : PRESETS[0].difficulty,
  );
  const [game, setGame] = useState<Game | null>(null);
  // Kept from one puzzle to the next.
  const [autoCandidates, setAutoCandidates] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const appRef = useRef<HTMLDivElement>(null);
  const takeFocusAlong = useViewFocus(appRef, game, showHowToPlay);

  /** Gives the screen back to the form, if a puzzle has it. */
  const leave = () => {
    if (!game) return;
    takeFocusAlong();
    setGame(null);
    onCleared?.();
  };

  const generator = useGenerator<Asked, Game>({
    first: initialRequest && { ...initialRequest, difficulty, from: "link" },
    generate: async ({ n, seed: asked, difficulty }, signal) => {
      const seed = asked ?? engine.randomSeed();
      const puzzle = engine.generatePuzzle(n, seed, difficulty ?? undefined, {
        signal,
      });
      return { ...(await puzzle), seed: seed.toString(), asked: difficulty };
    },
    onGenerated: (game, { n, from }) => {
      takeFocusAlong();
      setGame(game);
      // The host is told the difficulty asked for, which makes the same puzzle
      // again. The player shows the one that the puzzle has.
      if (from !== "link") onGenerated?.(n, game.seed, game.asked);
    },
    // "Next puzzle" leaves the solved puzzle on the screen, since the next one
    // mostly comes at once. When it does not, or fails, the form is there for it.
    onSlow: leave,
    onFailed: leave,
  });

  const howToPlay = showHowToPlay && (
    <HowToPlayModal onClose={() => setShowHowToPlay(false)} messages={t} />
  );

  if (game) {
    return (
      <div ref={appRef} tabIndex={-1} className="outline-none">
        <Player
          key={`${game.puzzle.n}-${game.seed}`}
          puzzle={game.puzzle}
          solution={game.solution}
          engine={engine}
          difficulty={game.difficulty}
          celebrate={celebrate}
          messages={t}
          onNewPuzzle={() => {
            generator.stop();
            leave();
          }}
          onNextPuzzle={() =>
            generator.start({
              n: game.puzzle.n,
              seed: null,
              difficulty: game.asked,
              from: "next",
            })
          }
          nextPuzzlePending={generator.request !== null}
          autoCandidates={autoCandidates}
          onAutoCandidatesChange={setAutoCandidates}
          onShowHowToPlay={() => setShowHowToPlay(true)}
          onComplete={onComplete}
        />
        <div className="-mt-2 mb-6">
          <MadeOf
            messages={t}
            choices={[t.form.sizeName(game.puzzle.n)]}
            difficulty={game.asked && t.difficulties[game.asked]}
            seed={game.seed}
          />
        </div>
        {howToPlay}
      </div>
    );
  }

  return (
    <div
      ref={appRef}
      tabIndex={-1}
      className="px-5 pt-5 pb-10 outline-none sm:pt-8"
    >
      <h1 className="mb-4 text-center text-2xl font-bold">{t.title}</h1>
      {generator.request?.from === "link" ? (
        <Notice
          button={
            generator.slow && {
              label: t.cancel,
              onPress: () => {
                generator.stop();
                onCleared?.();
              },
            }
          }
        >
          {t.form.preparing}
        </Notice>
      ) : (
        <GenerateForm
          messages={t}
          generator={generator}
          problem={generator.failed && problemText(generator.failed, t)}
          onGenerate={(seed) =>
            generator.start({ n: size, seed, difficulty, from: "form" })
          }
          onShowHowToPlay={() => setShowHowToPlay(true)}
        >
          <PresetChoice
            messages={t}
            names={t.difficulties}
            presets={PRESETS}
            value={PRESETS.find(
              (preset) =>
                preset.size === size && preset.difficulty === difficulty,
            )}
            onChange={(preset) => {
              setSize(preset.size);
              setDifficulty(preset.difficulty);
            }}
            picked={[
              [t.form.sizeName(size)],
              difficulty && t.difficulties[difficulty],
            ]}
          >
            <SizeChoice
              messages={t}
              sizes={PUZZLE_SIZES}
              value={size}
              onChange={setSize}
            />
            <DifficultyChoice
              messages={t}
              names={t.difficulties}
              difficulties={DIFFICULTIES}
              value={difficulty}
              onChange={setDifficulty}
            />
          </PresetChoice>
        </GenerateForm>
      )}
      {howToPlay}
    </div>
  );
}
