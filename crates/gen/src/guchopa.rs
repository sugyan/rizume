//! Generating one daily guchopa puzzle.

use guchopa_core::{Hands, Rules};
use guchopa_generator::{GeneratorParams, generate_seeded};
use guchopa_solver::logic::Difficulty;
use rand::Rng;

use crate::Generated;
use crate::tiers::Tier;

/// Generates a puzzle for `tier`, of the two-hand game with hands and signs
/// for clues. `rng` picks the difficulty and the seed; daily-gen passes the
/// operating system's random number generator.
pub fn generate_puzzle(tier: &Tier<Difficulty>, rng: &mut impl Rng) -> Result<Generated, String> {
    let difficulty = tier.difficulties[rng.random_range(0..tier.difficulties.len())];
    let seed = rng.next_u64();
    // The browser's generate() makes this same call, so the seed reproduces
    // the puzzle there. The generator doesn't run out of attempts at a
    // difficulty that it offers, so one seed is enough.
    let generated =
        generate_seeded(seed, &params(tier.n, difficulty)).map_err(|e| e.to_string())?;
    Ok(Generated {
        difficulty: generated.difficulty.to_string(),
        seed,
        puzzle: serde_json::to_string(&generated.puzzle).expect("a puzzle serializes"),
        solution: serde_json::to_string(&generated.solution).expect("a solution serializes"),
    })
}

/// What to ask the generator for.
fn params(n: u8, difficulty: Difficulty) -> GeneratorParams {
    GeneratorParams {
        difficulty: Some(difficulty),
        ..GeneratorParams::new(Rules { hands: Hands::Two }, n)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tiers::Tiers;
    use guchopa_core::Puzzle;
    use guchopa_solver::logic::LogicSolver;
    use guchopa_solver::{ExactSolver, Solver};
    use rand::SeedableRng;
    use rand_chacha::ChaCha20Rng;

    fn rng() -> ChaCha20Rng {
        ChaCha20Rng::seed_from_u64(20261222)
    }

    /// Checks what the frontend and the API rely on: a puzzle that reads back
    /// from its JSON, with one solution, the stored one, and the rating.
    #[test]
    fn every_tier_gets_a_puzzle_it_allows() {
        let tiers = Tiers::load().unwrap();
        let mut rng = rng();
        for (id, tier) in &tiers.guchopa_2 {
            for _ in 0..5 {
                let generated = generate_puzzle(tier, &mut rng).unwrap();
                let puzzle: Puzzle = serde_json::from_str(&generated.puzzle).unwrap();
                assert_eq!(puzzle.size(), tier.n, "{id}");
                let solutions = ExactSolver::new().solve(&puzzle, 2);
                assert_eq!(solutions.len(), 1, "{id}: one solution");
                assert_eq!(
                    serde_json::to_string(&solutions[0]).unwrap(),
                    generated.solution
                );
                let rating = LogicSolver::default()
                    .solve_with_difficulty(&puzzle)
                    .unwrap()
                    .difficulty
                    .unwrap();
                assert!(tier.difficulties.contains(&rating), "{id}: {rating}");
                assert_eq!(rating.to_string(), generated.difficulty);
            }
        }
    }

    #[test]
    fn the_seed_reproduces_the_puzzle() {
        let tier = &Tiers::load().unwrap().guchopa_2["advanced"];
        let generated = generate_puzzle(tier, &mut rng()).unwrap();
        // What the browser computes for ?size=8&difficulty=expert&seed=….
        let again = generate_seeded(generated.seed, &params(8, Difficulty::Expert)).unwrap();
        assert_eq!(
            serde_json::to_string(&again.puzzle).unwrap(),
            generated.puzzle
        );
    }

    #[test]
    fn refuses_what_the_engine_does_not_offer() {
        let tier = Tier {
            n: 5,
            every: None,
            difficulties: vec![Difficulty::Easy],
        };
        assert!(generate_puzzle(&tier, &mut rng()).is_err());
    }
}
