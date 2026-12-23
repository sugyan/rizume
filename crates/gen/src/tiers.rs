//! The daily puzzle tiers, read from `crates/gen/tiers.toml`
//! (docs/design.md, section 5.1).

use std::collections::BTreeMap;

use serde::Deserialize;

/// The tiers daily-gen generates, built into the binary.
const TIERS_TOML: &str = include_str!("../tiers.toml");

/// Every genre's tiers, by tier id. A genre that daily-gen can't generate yet
/// is an error, because `deny_unknown_fields` rejects its table.
#[derive(Debug, Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Tiers {
    pub skyscrapers: BTreeMap<String, Tier<skyscrapers_solver::Difficulty>>,
    pub guchopa: BTreeMap<String, Tier<guchopa_solver::logic::Difficulty>>,
    #[serde(rename = "zebra-loop")]
    pub zebra_loop: BTreeMap<String, Tier<zebra_loop_core::Difficulty>>,
}

/// One tier. `Difficulty` is the rating of the genre's solver.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Tier<Difficulty> {
    /// Board size.
    pub n: u8,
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
        if tiers.len() == 0 {
            return Err("tiers.toml: no tiers".into());
        }
        check("skyscrapers", &tiers.skyscrapers)?;
        check("guchopa", &tiers.guchopa)?;
        check("zebra-loop", &tiers.zebra_loop)?;
        for (id, tier) in &tiers.skyscrapers {
            // The engine's Latin square sampler needs 2 or more, and its
            // generator allows 9 at most. The other engines refuse a size
            // that they don't make.
            if !(2..=9).contains(&tier.n) {
                return Err(format!(
                    "tiers.toml: skyscrapers.{id}: n must be 2 to 9, not {}",
                    tier.n
                ));
            }
        }
        Ok(tiers)
    }

    /// The number of tiers, across all genres.
    pub fn len(&self) -> usize {
        self.skyscrapers.len() + self.guchopa.len() + self.zebra_loop.len()
    }
}

/// Checks what holds for the tiers of any genre.
fn check<D>(genre: &str, tiers: &BTreeMap<String, Tier<D>>) -> Result<(), String> {
    for (id, tier) in tiers {
        if !is_slug(id) {
            return Err(format!(
                "tiers.toml: tier id {id:?} is not a lowercase slug ([a-z0-9-]+)"
            ));
        }
        if tier.difficulties.is_empty() {
            return Err(format!("tiers.toml: {genre}.{id}: no difficulties"));
        }
    }
    Ok(())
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
    use std::fmt::Display;

    use super::*;

    /// Each tier's id, size and difficulties.
    fn summary<D: Display>(tiers: &BTreeMap<String, Tier<D>>) -> Vec<String> {
        tiers
            .iter()
            .map(|(id, tier)| {
                let difficulties: Vec<_> =
                    tier.difficulties.iter().map(ToString::to_string).collect();
                format!("{id}: {} {}", tier.n, difficulties.join("–"))
            })
            .collect()
    }

    #[test]
    fn tiers_toml_has_the_decided_tiers() {
        // docs/design.md, section 2.
        let tiers = Tiers::load().unwrap();
        assert_eq!(
            summary(&tiers.skyscrapers),
            [
                "advanced: 6 expert",
                "beginner: 4 easy–medium",
                "intermediate: 5 hard",
            ]
        );
        assert_eq!(
            summary(&tiers.guchopa),
            [
                "advanced: 8 expert",
                "beginner: 4 easy–medium",
                "intermediate: 6 hard",
            ]
        );
        assert_eq!(
            summary(&tiers.zebra_loop),
            [
                "advanced: 10 expert",
                "beginner: 6 easy",
                "intermediate: 8 hard",
            ]
        );
        assert_eq!(tiers.len(), 9);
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
            "[guchopa.a]\nn = 4\ndifficulties = []\n",
            "[guchopa.Beginner]\nn = 4\ndifficulties = [\"easy\"]\n",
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
