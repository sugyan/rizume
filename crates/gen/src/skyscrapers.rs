//! Generating one daily Skyscrapers puzzle, and rating one of free play.

use rand::{Rng, SeedableRng};
use rand_chacha::ChaCha20Rng;
use serde_json::Value;
use skyscrapers_core::Puzzle;
use skyscrapers_generator::{GenerateError, GeneratorParams, generate};
use skyscrapers_solver::{Difficulty, LogicSolver};

use crate::Generated;
use crate::free::{is_json_of, read};
use crate::tiers::Tier;

/// How many seeds to try before giving up. Each seed already makes the
/// generator try up to 100 Latin squares, so running out means the tier asks
/// for a size and difficulty that hardly ever occur together.
const MAX_SEEDS: usize = 20;

/// Generates a puzzle for `tier`. `rng` picks the difficulty and the seeds;
/// daily-gen passes the operating system's random number generator.
pub fn generate_puzzle(tier: &Tier<Difficulty>, rng: &mut impl Rng) -> Result<Generated, String> {
    let difficulty = tier.difficulties[rng.random_range(0..tier.difficulties.len())];
    let params = GeneratorParams::new(tier.n.into()).with_target_difficulty(difficulty);
    for _ in 0..MAX_SEEDS {
        let seed = rng.next_u64();
        // The browser's generate_puzzle(n, seed, difficulty) makes this same
        // call, so the seed reproduces the puzzle there.
        match generate(&mut ChaCha20Rng::seed_from_u64(seed), &params) {
            Ok((puzzle, solution, rated)) => {
                // With a target, the generator returns only puzzles it rates
                // at that target.
                if rated != Some(difficulty) {
                    return Err(format!(
                        "asked for a {difficulty} puzzle, got one rated {rated:?}"
                    ));
                }
                return Ok(Generated {
                    difficulty: difficulty.to_string(),
                    seed,
                    puzzle: serde_json::to_string(&puzzle).expect("a puzzle serializes"),
                    solution: serde_json::to_string(&solution).expect("a solution serializes"),
                });
            }
            Err(GenerateError::MaxAttemptsExceeded { .. }) => {}
        }
    }
    Err(format!(
        "no {difficulty} puzzle of size {} after {MAX_SEEDS} seeds",
        tier.n
    ))
}

/// The difficulty of an `n`×`n` puzzle whose only solution is `solution`, both in
/// the engine's JSON. `None` for anything else, and for a puzzle that the logic
/// solver can't solve.
pub fn rate(n: u8, puzzle: &Value, solution: &Value) -> Option<String> {
    let puzzle: Puzzle = read(puzzle)?;
    // The solver relies on these checks, which reading leaves out.
    if puzzle.validate().is_err() || puzzle.board.n() != usize::from(n) {
        return None;
    }
    // It never guesses, so what it finds is the only solution.
    let solved = LogicSolver.solve_with_difficulty(&puzzle, 1);
    if !is_json_of(solution, solved.solutions.first()?) {
        return None;
    }
    solved.difficulty.map(|difficulty| difficulty.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tiers::Tiers;
    use serde_json::json;
    use skyscrapers_core::Solution;
    use skyscrapers_solver::{BacktrackingSolver, Solver};

    fn rng() -> ChaCha20Rng {
        ChaCha20Rng::seed_from_u64(20261209)
    }

    #[test]
    fn every_tier_gets_a_puzzle_it_allows() {
        let tiers = Tiers::load().unwrap();
        let mut rng = rng();
        for (id, tier) in &tiers.skyscrapers {
            for _ in 0..5 {
                let generated = generate_puzzle(tier, &mut rng).unwrap();
                let difficulty = tier
                    .difficulties
                    .iter()
                    .find(|difficulty| difficulty.to_string() == generated.difficulty)
                    .unwrap_or_else(|| panic!("{id}: {}", generated.difficulty));
                check_puzzle(tier.n.into(), *difficulty, &generated);
            }
        }
    }

    /// Checks what the frontend and the API rely on: the JSON shapes, a
    /// unique solution that agrees with the givens and clues, and the rating.
    fn check_puzzle(n: usize, difficulty: Difficulty, generated: &Generated) {
        // The JSON shapes of generate_puzzle's `puzzle` and `solution`, which
        // skyscrapers-player's convertPuzzleResult reads.
        let puzzle_json: Value = serde_json::from_str(&generated.puzzle).unwrap();
        let solution_json: Value = serde_json::from_str(&generated.solution).unwrap();
        assert_eq!(puzzle_json["board"]["n"], json!(n));
        assert_eq!(puzzle_json["clues"]["n"], json!(n));
        for side in ["top", "bottom", "left", "right"] {
            assert_eq!(puzzle_json["clues"][side].as_array().unwrap().len(), n);
        }
        assert_eq!(puzzle_json["board"]["cells"].as_array().unwrap().len(), n);
        assert_eq!(solution_json["n"], json!(n));
        assert_eq!(solution_json["cells"].as_array().unwrap().len(), n);

        let puzzle: Puzzle = serde_json::from_str(&generated.puzzle).unwrap();
        let solution: Solution = serde_json::from_str(&generated.solution).unwrap();
        let solutions = BacktrackingSolver.solve(&puzzle, 2);
        assert_eq!(solutions.len(), 1, "the puzzle has a unique solution");
        assert_eq!(solutions[0], solution);
        assert_eq!(
            LogicSolver.solve_with_difficulty(&puzzle, 1).difficulty,
            Some(difficulty)
        );
    }

    #[test]
    fn the_seed_reproduces_the_puzzle() {
        let tiers = Tiers::load().unwrap();
        let tier = &tiers.skyscrapers["advanced"];
        let generated = generate_puzzle(tier, &mut rng()).unwrap();
        // What the browser computes for ?n=6&seed=…&difficulty=expert.
        let params = GeneratorParams::new(tier.n.into()).with_target_difficulty(Difficulty::Expert);
        let (puzzle, solution, _) =
            generate(&mut ChaCha20Rng::seed_from_u64(generated.seed), &params).unwrap();
        assert_eq!(serde_json::to_string(&puzzle).unwrap(), generated.puzzle);
        assert_eq!(
            serde_json::to_string(&solution).unwrap(),
            generated.solution
        );
    }

    #[test]
    fn picks_each_allowed_difficulty() {
        let tier = Tier {
            n: 4,
            every: None,
            difficulties: vec![Difficulty::Easy, Difficulty::Medium],
        };
        let mut rng = rng();
        let picked: Vec<_> = (0..20)
            .map(|_| generate_puzzle(&tier, &mut rng).unwrap().difficulty)
            .collect();
        assert!(picked.contains(&"easy".to_string()));
        assert!(picked.contains(&"medium".to_string()));
    }

    #[test]
    fn gives_up_on_impossible_tiers() {
        // A 2×2 puzzle never needs forcing chains.
        let tier = Tier {
            n: 2,
            every: None,
            difficulties: vec![Difficulty::Master],
        };
        let error = generate_puzzle(&tier, &mut rng()).err().unwrap();
        assert_eq!(error, "no master puzzle of size 2 after 20 seeds");
    }
}
