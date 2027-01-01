import { useState } from "react";
import type { Difficulty } from "../../players/shared/difficulty";
import { MadeOf } from "../../players/shared/Frame";
import { Notice } from "../../players/shared/GenerateForm";
import { randomSeed } from "../../players/shared/seed";
import { useGenerator } from "../../players/shared/use-generator";
import { usePlayerText, useText } from "../i18n/language";
import type { PlayerAction } from "../replay/recorder";
import { puzzlePath, type Genre } from "../routes";
import type { PuzzleGenre } from "../TimedPlay";
import { fetchNext } from "./api";
import FormPage from "./FormPage";
import FreePlayer from "./FreePlayer";
import KindForm from "./KindForm";
import {
  keepKind,
  lastKind,
  type Kind,
  type Recipe,
  type Settle,
} from "./kind";
import { showRecipe, useEntry } from "./use-entry";

/** What a genre brings to free play. */
interface FreeGenre<G extends Genre, Puzzle, Solution, Action> extends Omit<
  PuzzleGenre<G, Puzzle, Solution, Action>,
  "solve"
> {
  /** What its form offers. */
  settle: Settle;
  /** Makes a new puzzle, in the shapes in which the site stores it. */
  make: (
    kind: Kind,
    seed: bigint,
    signal: AbortSignal,
  ) => Promise<{
    puzzle: Puzzle;
    solution: Solution;
    /** Missing or null for a puzzle that the engine can't rate. */
    difficulty?: Difficulty | null;
  }>;
  /** Whether `make` failed with `error` since no puzzle was as hard as asked. */
  isNotFound?: (error: unknown) => boolean;
}

/** What the visitor asks for. */
interface Asked {
  kind: Kind;
  /** Null is one drawn at random. */
  seed: bigint | null;
  /** The address bar, or a button of the form. */
  from: "link" | "play" | "make";
}

/** A new puzzle. */
interface Game<Puzzle, Solution> {
  kind: Kind;
  puzzle: Puzzle;
  solution: Solution;
  /** What it was made of, with the kind that was asked for. */
  recipe: Recipe;
  from: Asked["from"];
}

/**
 * Free play of a genre, at /{genre}/free (docs/design.md, 3.4): a form that leads
 * to a stored puzzle which the visitor hasn't solved, or has the browser make a
 * new one, which is played on this page.
 */
export default function FreePlay<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
>(props: FreeGenre<G, Puzzle, Solution, Action>) {
  const { key, recipe } = useEntry(props.genre);
  return <Entry key={key} {...props} first={recipe} />;
}

function Entry<G extends Genre, Puzzle, Solution, Action extends PlayerAction>({
  settle,
  make,
  isNotFound,
  first,
  ...genreProps
}: FreeGenre<G, Puzzle, Solution, Action> & {
  /** The puzzle that the address bar asks for. */
  first: Recipe | null;
}) {
  const { genre, HowToPlay } = genreProps;
  const t = useText();
  const { form, cancel } = usePlayerText("guchopa").messages;
  const [wanted, setWanted] = useState<Partial<Kind>>(
    () => first?.kind ?? lastKind(genre) ?? {},
  );
  const settled = settle(wanted);
  const [game, setGame] = useState<Game<Puzzle, Solution> | null>(null);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const generator = useGenerator<
    Asked,
    { stored: string } | Game<Puzzle, Solution>
  >({
    first: first && { kind: settled.kind, seed: first.seed, from: "link" },
    generate: async ({ kind, seed, from }, signal) => {
      if (from === "play") {
        // Where the Worker doesn't answer, there are still new puzzles.
        const stored = await fetchNext(genre, kind, null, signal).catch(
          () => null,
        );
        signal.throwIfAborted();
        if (stored !== null) return { stored };
      }
      const recipe = { kind, seed: seed ?? randomSeed() };
      const made = await make(kind, recipe.seed, signal);
      const { puzzle, solution, difficulty = null } = made;
      return {
        kind: { ...kind, difficulty },
        puzzle,
        solution,
        recipe,
        from,
      };
    },
    onGenerated: (found, { kind }) => {
      keepKind(genre, kind);
      if ("stored" in found) {
        window.location.assign(puzzlePath(genre, found.stored));
        return;
      }
      showRecipe(genre, found.recipe);
      setGame(found);
      // The form's buttons are at its end, and the puzzle is at the top.
      window.scrollTo(0, 0);
    },
  });

  if (game) return <NewPuzzle {...genreProps} game={game} />;
  const { failed } = generator;
  return (
    <FormPage genre={genre}>
      {generator.request?.from === "link" ? (
        <Notice
          button={
            generator.slow && {
              label: cancel,
              onPress: () => {
                generator.stop();
                showRecipe(genre, null);
              },
            }
          }
        >
          {form.preparing}
        </Notice>
      ) : (
        <KindForm
          settled={settled}
          onChange={setWanted}
          generator={generator}
          problem={
            failed &&
            (failed.request.kind.difficulty && isNotFound?.(failed.error)
              ? form.notFound(
                  t.difficulties[failed.request.kind.difficulty],
                  failed.request.seed?.toString() ?? null,
                )
              : form.failed)
          }
          onPlay={() =>
            generator.start({ kind: settled.kind, seed: null, from: "play" })
          }
          onGenerate={(seed) =>
            generator.start({ kind: settled.kind, seed, from: "make" })
          }
          onShowHowToPlay={() => setShowHowToPlay(true)}
        />
      )}
      {showHowToPlay && (
        <HowToPlay genre={genre} onClose={() => setShowHowToPlay(false)} />
      )}
    </FormPage>
  );
}

/** A new puzzle, with what gives the same one again under it. */
function NewPuzzle<
  G extends Genre,
  Puzzle,
  Solution,
  Action extends PlayerAction,
>({
  game: { recipe, from, ...game },
  ...genreProps
}: Omit<PuzzleGenre<G, Puzzle, Solution, Action>, "solve"> & {
  game: Game<Puzzle, Solution>;
}) {
  const t = useText();
  const { messages } = usePlayerText("guchopa");
  const { kind: asked, seed } = recipe;
  const nameOf = ({ difficulty }: Kind) =>
    difficulty && t.difficulties[difficulty];
  const [askedName, name] = [nameOf(asked), nameOf(game.kind)];
  return (
    <FreePlayer
      {...genreProps}
      {...game}
      stored={null}
      asked={asked}
      focusStart={from !== "link"}
      intro={
        <p className="mb-3 text-sm">
          {askedName && name && askedName !== name && (
            <>
              {t.free.otherDifficulty(askedName, name)}
              {t.common.sentenceGap}
            </>
          )}
          {t.free.fresh}
        </p>
      }
      footer={
        <div className="-mt-4 px-5 pb-6">
          <MadeOf
            messages={messages}
            choices={[
              messages.form.sizeName(asked.n),
              ...(asked.style ? [messages.app.styleName[asked.style]] : []),
            ]}
            difficulty={askedName}
            seed={seed.toString()}
          />
        </div>
      }
    />
  );
}
