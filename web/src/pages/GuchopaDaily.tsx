import type { ComponentProps } from "react";
import DailyPlay from "../DailyPlay";
import { guchopaEngine, solveGuchopa } from "../engine/guchopa";
import type { GuchopaGenre } from "../guchopa";
import GuchopaHowToPlay from "../GuchopaHowToPlay";
import GuchopaPlayer from "../GuchopaPlayer";
import { guchopaCodes } from "../replay/guchopa";

/**
 * One daily puzzle of either of guchopa's games, at /guchopa-2/{date}/{tier}
 * and /guchopa-3/{date}/{tier}.
 */
export default function GuchopaDaily(props: {
  genre: GuchopaGenre;
  date: string;
  tier: string;
}) {
  return (
    <DailyPlay
      {...props}
      solve={solveGuchopa}
      codes={guchopaCodes}
      Board={Board}
      HowToPlay={GuchopaHowToPlay}
    />
  );
}

function Board(props: Omit<ComponentProps<typeof GuchopaPlayer>, "engine">) {
  return <GuchopaPlayer engine={guchopaEngine} {...props} />;
}
