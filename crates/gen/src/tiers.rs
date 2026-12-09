//! The daily puzzle tiers, read from `crates/gen/tiers.toml`
//! (docs/design.md, section 5.1).

use std::collections::BTreeMap;

use serde::Deserialize;
use skyscrapers_solver::Difficulty;

/// The tiers daily-gen generates, built into the binary.
const TIERS_TOML: &str = include_str!("../tiers.toml");

/// Every genre's tiers. A genre that daily-gen can't generate yet is an
/// error, because `deny_unknown_fields` rejects its table.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Tiers {
    /// Skyscrapers tiers by tier id.
    pub skyscrapers: BTreeMap<String, SkyscrapersTier>,
}

/// One Skyscrapers tier.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SkyscrapersTier {
    /// Board size.
    pub n: usize,
    /// The solver ratings the tier allows. Each day's puzzle gets one of
    /// them, chosen at random.
    pub difficulties: Vec<Difficulty>,
}

impl Tiers {
    /// The tiers in `tiers.toml`.
    pub fn load() -> Result<Self, String> {
        Self::parse(TIERS_TOML)
    }

    fn parse(text: &str) -> Result<Self, String> {
        let tiers: Self = toml::from_str(text).map_err(|e| format!("tiers.toml: {e}"))?;
        if tiers.skyscrapers.is_empty() {
            return Err("tiers.toml: no tiers".into());
        }
        for (id, tier) in &tiers.skyscrapers {
            if !is_slug(id) {
                return Err(format!(
                    "tiers.toml: tier id {id:?} is not a lowercase slug ([a-z0-9-]+)"
                ));
            }
            // The engine's Latin square sampler needs 2 or more, and its
            // generator allows 9 at most.
            if !(2..=9).contains(&tier.n) {
                return Err(format!(
                    "tiers.toml: skyscrapers.{id}: n must be 2 to 9, not {}",
                    tier.n
                ));
            }
            if tier.difficulties.is_empty() {
                return Err(format!("tiers.toml: skyscrapers.{id}: no difficulties"));
            }
        }
        Ok(tiers)
    }

    /// The number of tiers, across all genres.
    pub fn len(&self) -> usize {
        self.skyscrapers.len()
    }
}

/// Whether `id` is a lowercase slug, as genre and tier ids must be.
fn is_slug(id: &str) -> bool {
    !id.is_empty()
        && id
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tiers_toml_has_the_decided_tiers() {
        // docs/design.md, section 2: beginner 4×4 (Easy–Medium), intermediate
        // 5×5 (Hard), advanced 6×6 (Expert).
        let tiers = Tiers::load().unwrap();
        let summary: Vec<_> = tiers
            .skyscrapers
            .iter()
            .map(|(id, tier)| (id.as_str(), tier.n, tier.difficulties.clone()))
            .collect();
        assert_eq!(
            summary,
            [
                ("advanced", 6, vec![Difficulty::Expert]),
                ("beginner", 4, vec![Difficulty::Easy, Difficulty::Medium]),
                ("intermediate", 5, vec![Difficulty::Hard]),
            ]
        );
    }

    #[test]
    fn rejects_unknown_genres_and_fields() {
        assert!(
            Tiers::parse("[skyscrapers.a]\nn = 4\ndifficulties = [\"easy\"]\n[sudoku.a]\n")
                .is_err()
        );
        assert!(
            Tiers::parse("[skyscrapers.a]\nn = 4\ndifficulties = [\"easy\"]\nsize = 4\n").is_err()
        );
    }

    #[test]
    fn rejects_bad_tiers() {
        for text in [
            "",
            "[skyscrapers]\n",
            "[skyscrapers.Beginner]\nn = 4\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.\"a b\"]\nn = 4\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.a]\nn = 1\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.a]\nn = 10\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.a]\nn = 4\ndifficulties = []\n",
            "[skyscrapers.a]\nn = 4\ndifficulties = [\"Easy\"]\n",
            "[skyscrapers.a]\nn = 4\ndifficulties = [\"insane\"]\n",
            "[skyscrapers.a]\nn = 4\n",
        ] {
            assert!(Tiers::parse(text).is_err(), "{text:?}");
        }
    }

    #[test]
    fn slugs() {
        assert!(is_slug("beginner"));
        assert!(is_slug("tier-2"));
        assert!(!is_slug(""));
        assert!(!is_slug("Beginner"));
        assert!(!is_slug("tier_2"));
        assert!(!is_slug("tier 2"));
        assert!(!is_slug("ティア"));
    }
}
