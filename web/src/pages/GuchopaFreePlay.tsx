import { useEffect, useMemo, useState, type ComponentProps } from "react";
import { engineErrorCode, type EngineInfo } from "../../players/guchopa";
import { settle as settleAmong } from "../../players/guchopa/app/options";
import { Notice } from "../../players/shared/GenerateForm";
import {
  guchopaEngines,
  guchopaFreePlayEngine,
  solveFreeGuchopa,
} from "../engine/guchopa";
import FormPage from "../free/FormPage";
import FreePlay from "../free/FreePlay";
import FreePuzzle from "../free/FreePuzzle";
import type { Settle } from "../free/kind";
import { GUCHOPA_RULES, type GuchopaGenre } from "../guchopa";
import GuchopaHowToPlay from "../GuchopaHowToPlay";
import GuchopaPlayer from "../GuchopaPlayer";
import { usePlayerText } from "../i18n/language";
import { useKeptSwitch } from "../kept";

/**
 * Free play of one of guchopa's games: its form and new puzzles, at
 * /guchopa-2/free and /guchopa-3/free, or the stored puzzle with the id `puzzle`,
 * at /guchopa-2/puzzles/{id} and /guchopa-3/puzzles/{id}.
 */
export default function GuchopaFreePlay({
  genre,
  puzzle,
}: {
  genre: GuchopaGenre;
  puzzle: string | null;
}) {
  return puzzle === null ? (
    <NewPuzzles genre={genre} />
  ) : (
    <FreePuzzle
      genre={genre}
      id={puzzle}
      solve={solveFreeGuchopa}
      Board={Board}
      HowToPlay={GuchopaHowToPlay}
    />
  );
}

/** The engine says itself what it offers, so the form waits for it. */
function NewPuzzles({ genre }: { genre: GuchopaGenre }) {
  const { app } = usePlayerText("guchopa").messages;
  const engine = guchopaEngines[genre];
  const rules = GUCHOPA_RULES[genre];
  const [info, setInfo] = useState<EngineInfo | "loading" | "failed">(
    "loading",
  );
  useEffect(() => {
    if (info !== "loading") return;
    let dropped = false;
    engine.info().then(
      (info) => !dropped && setInfo(info),
      () => !dropped && setInfo("failed"),
    );
    return () => {
      dropped = true;
    };
  }, [engine, info]);
  const settle = useMemo(
    () => (typeof info === "string" ? null : settleWith(info)),
    [info],
  );

  if (settle === null) {
    return (
      <FormPage genre={genre}>
        {info === "failed" ? (
          <Notice
            alert
            button={{ label: app.retry, onPress: () => setInfo("loading") }}
          >
            {app.infoFailed}
          </Notice>
        ) : (
          <Notice>{app.loading}</Notice>
        )}
      </FormPage>
    );
  }
  return (
    <FreePlay
      genre={genre}
      Board={Board}
      HowToPlay={GuchopaHowToPlay}
      settle={settle}
      make={({ n, style, difficulty }, seed, signal) =>
        engine.generate(
          {
            rules,
            size: n,
            seed: seed.toString(),
            ...(style && { style }),
            ...(difficulty && { difficulty }),
          },
          { signal },
        )
      }
      isNotFound={(error) => engineErrorCode(error) === "target-not-reached"}
    />
  );
}

/** What the engine offers, as free play's form takes it. */
function settleWith(info: EngineInfo): Settle {
  return ({ n, style, difficulty }) => {
    const settled = settleAmong(info, {
      size: n,
      style: style ?? undefined,
      difficulty,
    });
    if (settled === null) throw new Error("The engine offers no puzzles.");
    const { settings, options } = settled;
    return {
      kind: {
        n: settings.size,
        style: settings.style,
        difficulty: settings.difficulty,
      },
      offer: options,
    };
  };
}

/** The player, whose automatic candidates stay on or off from puzzle to puzzle. */
function Board(props: Omit<ComponentProps<typeof GuchopaPlayer>, "engine">) {
  const [auto, turn] = useKeptSwitch("guchopa-auto-candidates", false);
  return (
    <GuchopaPlayer
      engine={guchopaFreePlayEngine}
      autoCandidates={auto}
      onAutoCandidatesChange={turn}
      {...props}
    />
  );
}
