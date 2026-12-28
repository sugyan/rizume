import { useEffect, useRef, useState } from "react";
import {
  DifficultyChoice,
  GenerateForm,
  Notice,
  SizeChoice,
} from "../../shared/GenerateForm";
import { useGenerator } from "../../shared/use-generator";
import type { Technique } from "../engine/hint";
import type { GenerateResult, ZebraLoopEngine } from "../engine/types";
import { defaultMessages } from "../messages/en";
import type { Messages } from "../messages/types";
import {
  DIFFICULTIES,
  PUZZLE_SIZES,
  type Board,
  type Difficulty,
} from "../types";
import { callHost } from "../utils/host";
import {
  forgetBoard,
  keepAutoCrosses,
  keepBoard,
  keptAutoCrosses,
  keptBoard,
  type GameStorage,
} from "../utils/storage";
import { HowToPlayModal } from "./HowToPlayModal";
import { Player } from "./Player";

/** A puzzle to generate. */
export interface PuzzleRequest {
  n: number;
  seed: bigint;
  difficulty?: Difficulty;
}

export interface PuzzleAppProps {
  /**
   * The engine that generates the puzzles and gives the hints. Keep the same
   * one across renders: a puzzle that is being generated starts over with
   * another engine.
   */
  engine: ZebraLoopEngine;
  /**
   * A puzzle to generate right away, for a host that restores one from
   * somewhere, such as a URL. Only that of the first render counts.
   */
  initialRequest?: PuzzleRequest | null;
  /**
   * Where to keep the marks on the board, such as `window.sessionStorage`, so
   * that they are there again when the same puzzle comes back after a reload.
   * They are kept until the board is empty or the player leaves the puzzle. The
   * switch for the automatic crosses is kept as well, and nothing else. By
   * default nothing is kept. A storage that throws is one that keeps nothing.
   */
  storage?: GameStorage;
  /**
   * Every text of the form, the player and How to play, for a host that has its
   * own. By default `defaultMessages`.
   */
  messages?: Messages;
  /**
   * Whether the form and the player have the name of the puzzle as their
   * heading, an `<h1>`, which they have by default.
   */
  showTitle?: boolean;
  /**
   * Called with what the player asked for once the puzzle is generated, so
   * that the host can record it: in the form, or with "Next puzzle", which asks
   * for the same as before with another seed. The difficulty is `null` where any
   * was asked for. It is not called for `initialRequest`, which the host knows.
   */
  onGenerated?: (
    n: number,
    seed: string,
    difficulty: Difficulty | null,
  ) => void;
  /**
   * Called when the player leaves a puzzle for the form. After "Next puzzle"
   * that is only where the next one does not come within a second.
   */
  onCleared?: () => void;
  /**
   * Called when the puzzle on the screen is solved, as `onComplete` of
   * `<Player>` is, for a host that celebrates it in its own way.
   */
  onComplete?: () => void;
}

/** What the engine is asked for. */
interface Asked {
  n: number;
  /** `null` is one drawn at random. */
  seed: bigint | null;
  /** `null` is any. */
  difficulty: Difficulty | null;
  /** Where the request comes from. The host knows that of a link already. */
  from: "link" | "form" | "next";
}

/** The puzzle on the screen, with the marks that were kept for it. */
interface Game extends GenerateResult {
  /** Tells it from the one before, which may be the same puzzle. */
  number: number;
  seed: string;
  /** The difficulty that was asked for, if any. */
  asked: Difficulty | null;
  board?: Board;
}

/**
 * The whole app for one puzzle at a time: the form that asks for a puzzle, the
 * player, and How to play.
 *
 * It knows nothing of where it runs. What a host does with the parameters of a
 * puzzle, such as keeping them in the URL, goes through the callbacks.
 */
export function PuzzleApp({
  engine,
  initialRequest,
  storage,
  messages: texts = defaultMessages,
  showTitle = true,
  onGenerated,
  onCleared,
  onComplete,
}: PuzzleAppProps) {
  const [size, setSize] = useState<number>(
    PUZZLE_SIZES.find((n) => n === initialRequest?.n) ?? PUZZLE_SIZES[0],
  );
  const [difficulty, setDifficulty] = useState<Difficulty | null>(
    initialRequest ? (initialRequest.difficulty ?? null) : DIFFICULTIES[0],
  );
  const [game, setGame] = useState<Game | null>(null);
  // How to play is open, and at which technique.
  const [showHowToPlay, setShowHowToPlay] = useState<
    { technique?: Technique } | false
  >(false);
  // A preference of the player, which is kept while no puzzle is on the screen.
  const [autoCrosses, setAutoCrosses] = useState(() =>
    keptAutoCrosses(storage),
  );
  const appRef = useRef<HTMLDivElement>(null);
  // Whether the focus has yet to follow from the form to the player, or back.
  const focusDueRef = useRef(false);
  // Whether the puzzle came by itself. Nobody is at the keys then, and a ring
  // round the board would only puzzle.
  const quietRef = useRef(false);

  /** Gives the screen back to the form, if a puzzle has it. */
  const leave = () => {
    if (!game) return;
    // The player has left the marks for good, also where the next puzzle turns
    // out to be the same.
    forgetBoard(storage, game.puzzle);
    focusDueRef.current = true;
    setGame(null);
    callHost(onCleared);
  };

  const generator = useGenerator<Asked, GenerateResult & { seed: string }>({
    first: initialRequest && { ...initialRequest, difficulty, from: "link" },
    generate: async ({ n, seed: asked, difficulty }, signal) => {
      const seed = asked ?? engine.randomSeed();
      const puzzle = engine.generatePuzzle(n, seed, difficulty ?? undefined, {
        signal,
      });
      return { ...(await puzzle), seed: seed.toString() };
    },
    onGenerated: (result, { n, difficulty, from }) => {
      focusDueRef.current = true;
      quietRef.current = from === "link";
      if (game) forgetBoard(storage, game.puzzle);
      setGame({
        ...result,
        number: (game?.number ?? 0) + 1,
        asked: difficulty,
        board: keptBoard(storage, result.puzzle),
      });
      if (from !== "link") callHost(onGenerated, n, result.seed, difficulty);
    },
    // "Next puzzle" leaves the solved puzzle on the screen, since the next one
    // mostly comes at once. When it does not, or fails, the form is there for it.
    onSlow: leave,
    onFailed: leave,
  });

  // What had the focus goes away with the form or the player, and the keys of
  // the board work only while the player has it. How to play keeps the focus
  // until it is closed, and so does what is outside of the app.
  useEffect(() => {
    const app = appRef.current;
    if (!app || !focusDueRef.current || showHowToPlay) return;
    focusDueRef.current = false;
    const root = app.getRootNode() as Partial<DocumentOrShadowRoot>;
    const focused = root.activeElement ?? document.activeElement;
    if (focused && focused !== document.body && !app.contains(focused)) return;
    const target = app.querySelector<HTMLElement | SVGElement>(
      game ? ".zebra-playable" : "form input:checked",
    );
    if (game && quietRef.current) target?.setAttribute("data-quiet", "");
    target?.focus({ preventScroll: true });
  }, [game, showHowToPlay]);

  return (
    <div
      ref={appRef}
      className="zebra-app flex w-full flex-col items-center dark:text-slate-100"
    >
      {game ? (
        <Player
          key={game.number}
          puzzle={game.puzzle}
          solution={game.solution}
          initialBoard={game.board}
          onBoardChange={(board) => keepBoard(storage, game.puzzle, board)}
          difficulty={game.difficulty}
          engine={engine}
          messages={texts}
          showTitle={showTitle}
          autoCrosses={autoCrosses}
          onAutoCrossesChange={(on) => {
            setAutoCrosses(on);
            keepAutoCrosses(storage, on);
          }}
          onNewPuzzle={() => {
            generator.stop();
            leave();
          }}
          onComplete={onComplete}
          onNextPuzzle={() =>
            generator.start({
              n: game.puzzle.n,
              seed: null,
              difficulty: game.asked,
              from: "next",
            })
          }
          nextPuzzlePending={generator.request !== null}
          onShowHowToPlay={(technique) => setShowHowToPlay({ technique })}
          notice={
            game.asked &&
            game.exact === false && (
              <p
                role="status"
                className="mb-1 rounded-md bg-amber-100 px-3 py-1 text-center text-xs dark:bg-amber-900/30 dark:text-amber-100"
              >
                {texts.notExact(
                  texts.difficulties[game.asked],
                  texts.difficulties[game.difficulty],
                )}
              </p>
            )
          }
          footer={
            <p className="pt-2 text-center text-xs text-gray-600 zebra-beside:text-left dark:text-slate-400">
              {texts.seedOf(game.seed)}
            </p>
          }
        />
      ) : (
        <>
          {showTitle && (
            <h1 className="mb-4 text-2xl font-bold">{texts.title}</h1>
          )}
          {generator.request?.from === "link" ? (
            <Notice
              button={
                generator.slow && {
                  label: texts.cancel,
                  onPress: () => {
                    generator.stop();
                    callHost(onCleared);
                  },
                }
              }
            >
              {texts.form.preparing}
            </Notice>
          ) : (
            <GenerateForm
              messages={texts}
              generator={generator}
              problem={generator.failed && texts.form.failed}
              onGenerate={(seed) =>
                generator.start({ n: size, seed, difficulty, from: "form" })
              }
              onShowHowToPlay={() => setShowHowToPlay({})}
            >
              <SizeChoice
                messages={texts}
                sizes={PUZZLE_SIZES}
                value={size}
                onChange={setSize}
              />
              <DifficultyChoice
                messages={texts}
                names={texts.difficulties}
                difficulties={DIFFICULTIES}
                value={difficulty}
                onChange={setDifficulty}
              />
            </GenerateForm>
          )}
        </>
      )}
      {showHowToPlay && (
        <HowToPlayModal
          messages={texts}
          technique={showHowToPlay.technique}
          onClose={() => setShowHowToPlay(false)}
        />
      )}
    </div>
  );
}
