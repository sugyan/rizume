//! Generating one daily Zebra Loop puzzle, and rating one of free play.

use rand::Rng;
use serde_json::Value;
use zebra_loop_core::{Difficulty, Puzzle};
use zebra_loop_generator::{Params, bottlenecks, generate, proposed_band};
use zebra_loop_solver::exact::unique_solution;
use zebra_loop_solver::logic::rating;

use crate::Generated;
use crate::free::{is_json_of, read};
use crate::tiers::Tier;

/// How many seeds to try before giving up. On the boards that the tiers have,
/// about two in five fit or more, so running out means that the tier asks for a
/// size and difficulty that hardly ever occur together.
const MAX_SEEDS: usize = 100;

/// Generates a puzzle for `tier`. `rng` picks the difficulty and the seeds;
/// daily-gen passes the operating system's random number generator.
pub fn generate_puzzle(tier: &Tier<Difficulty>, rng: &mut impl Rng) -> Result<Generated, String> {
    let difficulty = tier.difficulties[rng.random_range(0..tier.difficulties.len())];
    let n = usize::from(tier.n);
    // How often a puzzle needs its hardest techniques, which varies a lot
    // within a difficulty. The generator can look for a puzzle in this band
    // itself, but the browser's doesn't, and the seed has to reproduce the
    // puzzle there.
    let band = proposed_band(n, difficulty);
    for _ in 0..MAX_SEEDS {
        let seed = rng.next_u64();
        // The browser's generate_puzzle(n, seed, difficulty) makes this same
        // call.
        let generated =
            generate(n, seed, Some(difficulty), &Params::default()).map_err(|e| e.to_string())?;
        let fits = generated.exact
            && band.as_ref().is_none_or(|band| {
                bottlenecks(&generated.puzzle).is_some_and(|count| band.contains(&count))
            });
        if fits {
            return Ok(Generated {
                difficulty: difficulty.to_string(),
                seed,
                puzzle: serde_json::to_string(&generated.puzzle).expect("a puzzle serializes"),
                solution: serde_json::to_string(&generated.solution)
                    .expect("a solution serializes"),
            });
        }
    }
    Err(format!(
        "no {difficulty} puzzle of size {n} after {MAX_SEEDS} seeds"
    ))
}

/// The difficulty of an `n`×`n` puzzle whose only solution is `solution`, both in
/// the engine's JSON. `None` for anything else, and for a puzzle that the logic
/// solver can't solve.
pub fn rate(n: u8, puzzle: &Value, solution: &Value) -> Option<String> {
    let puzzle: Puzzle = read(puzzle)?;
    if puzzle.grid().n() != usize::from(n) {
        return None;
    }
    // The logic solver comes first, since it is quick with any puzzle. The exact
    // one is quick with those that logic solves.
    let difficulty = rating(&puzzle)?;
    let only = unique_solution(&puzzle).ok()?;
    is_json_of(solution, &only).then(|| difficulty.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tiers::Tiers;
    use daily_core::Date;
    use rand::SeedableRng;
    use rand_chacha::ChaCha20Rng;

    fn rng() -> ChaCha20Rng {
        ChaCha20Rng::seed_from_u64(20261223)
    }

    /// Checks what the frontend and the API rely on: a puzzle that reads back
    /// from its JSON, with one solution, the stored one, and the rating.
    #[test]
    fn every_tier_gets_a_puzzle_it_allows() {
        let tiers = Tiers::load().unwrap();
        let mut rng = rng();
        for (id, tier) in &tiers.zebra_loop {
            // Five days in a row have both of the advanced tier's sizes.
            for days in 0..5 {
                let tier = &tier.on(Date::at(0).add_days(days));
                let generated = generate_puzzle(tier, &mut rng).unwrap();
                let puzzle: Puzzle = serde_json::from_str(&generated.puzzle).unwrap();
                assert_eq!(puzzle.grid().n(), usize::from(tier.n), "{id}");
                assert_eq!(
                    serde_json::to_string(&unique_solution(&puzzle).unwrap()).unwrap(),
                    generated.solution
                );
                let rating = rating(&puzzle).unwrap();
                assert!(tier.difficulties.contains(&rating), "{id}: {rating}");
                assert_eq!(rating.to_string(), generated.difficulty);
            }
        }
    }

    #[test]
    fn the_seed_reproduces_the_puzzle() {
        let tier = &Tiers::load().unwrap().zebra_loop["advanced"];
        let generated = generate_puzzle(tier, &mut rng()).unwrap();
        // What the browser computes for ?n=8&seed=…&difficulty=expert.
        let again = generate(
            8,
            generated.seed,
            Some(Difficulty::Expert),
            &Params::default(),
        )
        .unwrap();
        assert_eq!(
            serde_json::to_string(&again.puzzle).unwrap(),
            generated.puzzle
        );
    }

    #[test]
    fn refuses_what_the_engine_does_not_make() {
        let tier = Tier {
            n: 3,
            every: None,
            difficulties: vec![Difficulty::Easy],
        };
        assert!(generate_puzzle(&tier, &mut rng()).is_err());
    }
}
