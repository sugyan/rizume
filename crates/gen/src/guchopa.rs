//! Generating one daily puzzle of either of guchopa's games, and rating one of
//! free play.

use guchopa_core::{Hands, Puzzle, Rules};
use guchopa_generator::{GeneratorParams, generate_seeded};
use guchopa_solver::logic::{Difficulty, LogicSolver};
use rand::Rng;
use serde_json::Value;

use crate::Generated;
use crate::free::{is_json_of, read};
use crate::tiers::Tier;

/// Generates a puzzle for `tier`, of the game with `hands` hands, and with
/// hands and signs for clues. `rng` picks the difficulty and the seed;
/// daily-gen passes the operating system's random number generator.
pub fn generate_puzzle(
    hands: Hands,
    tier: &Tier<Difficulty>,
    rng: &mut impl Rng,
) -> Result<Generated, String> {
    let difficulty = tier.difficulties[rng.random_range(0..tier.difficulties.len())];
    let seed = rng.next_u64();
    // The browser's generate() makes this same call, so the seed reproduces
    // the puzzle there. The generator doesn't run out of attempts at a
    // difficulty that it offers, so one seed is enough.
    let generated =
        generate_seeded(seed, &params(hands, tier.n, difficulty)).map_err(|e| e.to_string())?;
    Ok(Generated {
        difficulty: generated.difficulty.to_string(),
        seed,
        puzzle: serde_json::to_string(&generated.puzzle).expect("a puzzle serializes"),
        solution: serde_json::to_string(&generated.solution).expect("a solution serializes"),
    })
}

/// The difficulty of an `n`×`n` puzzle of the game with `hands` hands whose only
/// solution is `solution`, both in the engine's JSON. `None` for anything else,
/// and for a puzzle that the logic solver can't solve.
pub fn rate(hands: Hands, n: u8, puzzle: &Value, solution: &Value) -> Option<String> {
    let puzzle: Puzzle = read(puzzle)?;
    if puzzle.rules() != (Rules { hands }) || puzzle.size() != n {
        return None;
    }
    // It never guesses, so what it finds is the only solution.
    let solved = LogicSolver::default().solve_with_difficulty(&puzzle).ok()?;
    if !is_json_of(solution, &solved.solution?) {
        return None;
    }
    solved.difficulty.map(|difficulty| difficulty.to_string())
}

/// What to ask the generator for.
fn params(hands: Hands, n: u8, difficulty: Difficulty) -> GeneratorParams {
    GeneratorParams {
        difficulty: Some(difficulty),
        ..GeneratorParams::new(Rules { hands }, n)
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
        for (hands, tiers) in [
            (Hands::Two, &tiers.guchopa_2),
            (Hands::Three, &tiers.guchopa_3),
        ] {
            for (id, tier) in tiers {
                let id = format!("{hands} hands, {id}");
                for _ in 0..5 {
                    let generated = generate_puzzle(hands, tier, &mut rng).unwrap();
                    let puzzle: Puzzle = serde_json::from_str(&generated.puzzle).unwrap();
                    assert_eq!(puzzle.rules(), Rules { hands }, "{id}");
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
    }

    #[test]
    fn the_seed_reproduces_the_puzzle() {
        let tiers = Tiers::load().unwrap();
        for (hands, tier) in [
            (Hands::Two, &tiers.guchopa_2["advanced"]),
            (Hands::Three, &tiers.guchopa_3["advanced"]),
        ] {
            let generated = generate_puzzle(hands, tier, &mut rng()).unwrap();
            // What the browser computes for the same size, difficulty and seed.
            let params = params(hands, tier.n, tier.difficulties[0]);
            let again = generate_seeded(generated.seed, &params).unwrap();
            assert_eq!(
                serde_json::to_string(&again.puzzle).unwrap(),
                generated.puzzle
            );
        }
    }

    #[test]
    fn refuses_what_the_engine_does_not_offer() {
        for (hands, n, difficulty) in [
            (Hands::Two, 5, Difficulty::Easy),
            (Hands::Three, 8, Difficulty::Easy),
            (Hands::Three, 6, Difficulty::Expert),
        ] {
            let tier = Tier {
                n,
                every: None,
                difficulties: vec![difficulty],
            };
            assert!(generate_puzzle(hands, &tier, &mut rng()).is_err());
        }
    }
}
