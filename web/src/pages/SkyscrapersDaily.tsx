import type { ComponentProps } from "react";
import DailyPlay from "../DailyPlay";
import { skyscrapersEngine, solveSkyscrapers } from "../engine/skyscrapers";
import { skyscrapersCodes } from "../replay/skyscrapers";
import SkyscrapersHowToPlay from "../SkyscrapersHowToPlay";
import SkyscrapersPlayer from "../SkyscrapersPlayer";

/** One daily Skyscrapers puzzle, at /skyscrapers/{date}/{tier}. */
export default function SkyscrapersDaily(props: {
  date: string;
  tier: string;
}) {
  return (
    <DailyPlay
      {...props}
      genre="skyscrapers"
      solve={solveSkyscrapers}
      codes={skyscrapersCodes}
      Board={Board}
      HowToPlay={SkyscrapersHowToPlay}
    />
  );
}

function Board(
  props: Omit<ComponentProps<typeof SkyscrapersPlayer>, "engine">,
) {
  return <SkyscrapersPlayer engine={skyscrapersEngine} {...props} />;
}
