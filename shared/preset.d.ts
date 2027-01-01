import type { Difficulty } from "./difficulty";
/** The tiers that the form names, from the easiest on. */
export type Tier = "beginner" | "intermediate" | "advanced";
/** A size and a difficulty that go well together, which the form recommends. */
export interface Preset {
    tier: Tier;
    size: number;
    difficulty: Difficulty;
}
