import { HowToPlayModal } from "zebra-loop-player";
import { useLanguage } from "./i18n/language";

/** Zebra Loop's rules, in a dialog. */
export default function ZebraLoopHowToPlay({
  onClose,
}: {
  onClose: () => void;
}) {
  return <HowToPlayModal lang={useLanguage()} onClose={onClose} />;
}
