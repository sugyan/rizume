import type { ComponentProps } from "react";
import DailyPlay from "../DailyPlay";
import { solveZebraLoop, zebraLoopEngine } from "../engine/zebra-loop";
import { zebraLoopCodes } from "../replay/zebra-loop";
import ZebraLoopHowToPlay from "../ZebraLoopHowToPlay";
import ZebraLoopPlayer from "../ZebraLoopPlayer";

/** One daily Zebra Loop puzzle, at /zebra-loop/{date}/{tier}. */
export default function ZebraLoopDaily(props: { date: string; tier: string }) {
  return (
    <DailyPlay
      {...props}
      genre="zebra-loop"
      solve={solveZebraLoop}
      codes={zebraLoopCodes}
      Board={Board}
      HowToPlay={ZebraLoopHowToPlay}
    />
  );
}

function Board(props: Omit<ComponentProps<typeof ZebraLoopPlayer>, "engine">) {
  return <ZebraLoopPlayer engine={zebraLoopEngine} {...props} />;
}
