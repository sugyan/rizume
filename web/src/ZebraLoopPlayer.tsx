import { useState } from "react";
import {
  HowToPlayModal,
  Player,
  type GameAction,
  type PlayerProps,
  type Puzzle,
  type Solution,
  type Technique,
} from "../players/zebra-loop";
import { usePlayerText } from "./i18n/language";
import type { BoardProps } from "./TimedPlay";

/**
 * Zebra Loop's player, whose heading names the puzzle. From a hint, it opens the
 * rules at the hint's technique.
 */
export default function ZebraLoopPlayer({
  difficulty,
  ...props
}: BoardProps<Puzzle, Solution, GameAction> &
  Pick<PlayerProps, "engine" | "autoCrosses" | "onAutoCrossesChange">) {
  const text = usePlayerText("zebra-loop");
  const [rules, setRules] = useState<{ technique?: Technique } | null>(null);
  return (
    <div className="zebra-app mx-auto max-w-2xl px-5 pt-5 pb-10">
      <Player
        {...text}
        {...props}
        difficulty={difficulty ?? undefined}
        onShowHowToPlay={(technique) => setRules({ technique })}
      />
      {rules && (
        <HowToPlayModal
          {...text}
          technique={rules.technique}
          onClose={() => setRules(null)}
        />
      )}
    </div>
  );
}
