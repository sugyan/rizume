import type { Step } from "../engine/types";
import { type HintContext, type HintFrame } from "./frame";
/** The frames of a step of the two-hand game; see `hintFrames`. */
export declare function twoHandFrames(step: Step, context: HintContext): HintFrame[];
