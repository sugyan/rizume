import { HowToPlayModal } from "../players/zebra-loop";
import { usePlayerText } from "./i18n/language";

/** Zebra Loop's rules, in a dialog. */
export default function ZebraLoopHowToPlay({
  onClose,
}: {
  onClose: () => void;
}) {
  return <HowToPlayModal {...usePlayerText("zebra-loop")} onClose={onClose} />;
}
