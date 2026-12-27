import { HowToPlay } from "../players/guchopa";
import { useGuchopaTheme } from "./appearance";
import { GUCHOPA_RULES, type GuchopaGenre } from "./guchopa";
import { usePlayerText } from "./i18n/language";

/** The rules of one of guchopa's games, in a dialog. */
export default function GuchopaHowToPlay({
  genre = "guchopa-2",
  onClose,
}: {
  genre?: GuchopaGenre;
  onClose: () => void;
}) {
  return (
    <HowToPlay
      rules={GUCHOPA_RULES[genre]}
      {...usePlayerText("guchopa")}
      theme={useGuchopaTheme()}
      onClose={onClose}
    />
  );
}
