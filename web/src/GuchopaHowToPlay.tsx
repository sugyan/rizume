import { HowToPlay } from "guchopa-player";
import { useGuchopaTheme } from "./appearance";

/** Guchopa's rules, in a dialog. */
export default function GuchopaHowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <HowToPlay
      rules={{ hands: 2 }}
      theme={useGuchopaTheme()}
      onClose={onClose}
    />
  );
}
