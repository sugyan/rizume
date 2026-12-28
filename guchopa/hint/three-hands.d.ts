import type { Step } from "../engine/types";
import { type HintContext, type HintFrame } from "./frame";
/** The frames of a step of the three-hand game; see `hintFrames`. */
export declare function threeHandFrames(step: Step, context: HintContext): HintFrame[];
