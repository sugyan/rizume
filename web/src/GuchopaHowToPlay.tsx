import { HowToPlay } from "../players/guchopa";
import { useGuchopaTheme } from "./appearance";
import { usePlayerText } from "./i18n/language";

/** Guchopa's rules, in a dialog. */
export default function GuchopaHowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <HowToPlay
      rules={{ hands: 2 }}
      {...usePlayerText("guchopa")}
      theme={useGuchopaTheme()}
      onClose={onClose}
    />
  );
}
