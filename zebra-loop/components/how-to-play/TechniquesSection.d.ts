import { type Technique } from "../../engine/hint";
import type { Messages } from "../../messages/types";
import { type Assist } from "../../types";
/**
 * The techniques that the hints name, by the lowest difficulty that may need
 * them. The easy ones are open to everybody. The others are folded on a phone,
 * where they would make the window very long, but for the one that the window
 * opens at.
 */
export declare function TechniquesSection({ texts, titleId, technique: wanted, assist, onTechnique, }: {
    texts: Messages;
    titleId: string;
    technique?: Technique;
    assist: Assist;
    /** Leads to the lesson of a technique. */
    onTechnique: (technique: Technique) => void;
}): import("react").JSX.Element;
