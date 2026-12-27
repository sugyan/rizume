import { HowToPlayModal } from "../players/skyscrapers";
import { usePlayerText } from "./i18n/language";

/** Skyscrapers' rules, in a dialog. */
export default function SkyscrapersHowToPlay({
  onClose,
}: {
  onClose: () => void;
}) {
  return <HowToPlayModal {...usePlayerText("skyscrapers")} onClose={onClose} />;
}
