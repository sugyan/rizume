//! The daily puzzle tiers, read from `crates/gen/tiers.toml`
//! (docs/design.md, section 5.1).

use std::collections::BTreeMap;

use daily_core::Date;
use serde::Deserialize;

/// The tiers daily-gen generates, built into the binary.
const TIERS_TOML: &str = include_str!("../tiers.toml");

/// Every genre's tiers, by tier id. A genre that daily-gen can't generate yet
/// is an error, because `deny_unknown_fields` rejects its table.
#[derive(Debug, Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Tiers {
    pub skyscrapers: BTreeMap<String, Tier<skyscrapers_solver::Difficulty>>,
    #[serde(rename = "guchopa-2")]
    pub guchopa_2: BTreeMap<String, Tier<guchopa_solver::logic::Difficulty>>,
    #[serde(rename = "guchopa-3")]
    pub guchopa_3: BTreeMap<String, Tier<guchopa_solver::logic::Difficulty>>,
    #[serde(rename = "zebra-loop")]
    pub zebra_loop: BTreeMap<String, Tier<zebra_loop_core::Difficulty>>,
}

/// One tier. `Difficulty` is the rating of the genre's solver.
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Tier<Difficulty> {
    /// Board size.
    pub n: u8,
    /// Another board size for some of the days.
    pub every: Option<Every>,
    /// The solver ratings the tier allows. Each day's puzzle gets one of
    /// them, chosen at random.
    pub difficulties: Vec<Difficulty>,
}

/// The board size on one day in every few.
#[derive(Clone, Copy, Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Every {
    /// How many days there are from one of these days to the next.
    pub days: u8,
    /// Their board size.
    pub n: u8,
}

impl<Difficulty: Clone> Tier<Difficulty> {
    /// The tier as it is on `date`, with that day's board size. The date alone
    /// settles which days are those of `every`: counted from 1970-01-01, their
    /// number is a multiple of `days`.
    pub fn on(&self, date: Date) -> Self {
        let n = match self.every {
            Some(every) if date.days_since_epoch() % i64::from(every.days) == 0 => every.n,
            _ => self.n,
        };
        Self {
            n,
            every: None,
            difficulties: self.difficulties.clone(),
        }
    }
}

impl<Difficulty> Tier<Difficulty> {
    /// The board sizes the tier has, whatever the day.
    pub fn sizes(&self) -> impl Iterator<Item = u8> {
        [self.n].into_iter().chain(self.every.map(|every| every.n))
    }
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
        check("guchopa-2", &tiers.guchopa_2)?;
        check("guchopa-3", &tiers.guchopa_3)?;
        check("zebra-loop", &tiers.zebra_loop)?;
        for (id, tier) in &tiers.skyscrapers {
            // The engine's Latin square sampler needs 2 or more, and its
            // generator allows 9 at most. The other engines refuse a size
            // that they don't make.
            if let Some(n) = tier.sizes().find(|n| !(2..=9).contains(n)) {
                return Err(format!(
                    "tiers.toml: skyscrapers.{id}: n must be 2 to 9, not {n}"
                ));
            }
        }
        Ok(tiers)
    }

    /// The number of tiers, across all genres.
    pub fn len(&self) -> usize {
        self.skyscrapers.len() + self.guchopa_2.len() + self.guchopa_3.len() + self.zebra_loop.len()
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
        if tier.every.is_some_and(|every| every.days < 2) {
            return Err(format!(
                "tiers.toml: {genre}.{id}: every.days must be 2 or more"
            ));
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

    /// Each tier's id, sizes and difficulties.
    fn summary<D: Display>(tiers: &BTreeMap<String, Tier<D>>) -> Vec<String> {
        tiers
            .iter()
            .map(|(id, tier)| {
                let difficulties: Vec<_> =
                    tier.difficulties.iter().map(ToString::to_string).collect();
                let every = tier.every.map_or(String::new(), |every| {
                    format!(" (every {} days {})", every.days, every.n)
                });
                format!("{id}: {}{every} {}", tier.n, difficulties.join("–"))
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
            summary(&tiers.guchopa_2),
            [
                "advanced: 8 expert",
                "beginner: 6 easy",
                "intermediate: 6 hard",
            ]
        );
        assert_eq!(
            summary(&tiers.guchopa_3),
            [
                "advanced: 9 expert",
                "beginner: 9 easy",
                "intermediate: 9 medium",
            ]
        );
        assert_eq!(
            summary(&tiers.zebra_loop),
            [
                "advanced: 8 (every 4 days 9) expert",
                "beginner: 6 easy",
                "intermediate: 8 hard",
            ]
        );
        assert_eq!(tiers.len(), 12);
    }

    #[test]
    fn a_tier_can_have_another_size_every_few_days() {
        let tiers = Tiers::parse(
            "[zebra-loop.a]\nn = 8\nevery = { days = 4, n = 9 }\ndifficulties = [\"expert\"]\n",
        )
        .unwrap();
        let tier = &tiers.zebra_loop["a"];
        let size = |text: &str| tier.on(Date::parse(text).unwrap()).n;
        let first = Date::parse("2026-12-27").unwrap();
        let sizes: Vec<_> = (0..12)
            .map(|days| tier.on(first.add_days(days)).n)
            .collect();
        assert_eq!(sizes, [8, 8, 9, 8, 8, 8, 9, 8, 8, 8, 9, 8]);
        // The date alone settles it, whichever day daily-gen runs on.
        assert_eq!([size("1970-01-01"), size("1969-12-31")], [9, 8]);
        assert_eq!(tier.sizes().collect::<Vec<_>>(), [8, 9]);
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
            "[guchopa-2.a]\nn = 4\ndifficulties = []\n",
            "[guchopa-2.Beginner]\nn = 4\ndifficulties = [\"easy\"]\n",
            "[guchopa-3.a]\nn = 6\ndifficulties = []\n",
            "[skyscrapers.a]\nn = 4\ndifficulties = [\"Easy\"]\n",
            "[skyscrapers.a]\nn = 4\ndifficulties = [\"insane\"]\n",
            "[skyscrapers.a]\nn = 4\n",
            "[skyscrapers.a]\nn = 4\nevery = { days = 4, n = 10 }\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.a]\nn = 4\nevery = { days = 1, n = 5 }\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.a]\nn = 4\nevery = { days = 0, n = 5 }\ndifficulties = [\"easy\"]\n",
            "[skyscrapers.a]\nn = 4\nevery = { n = 5 }\ndifficulties = [\"easy\"]\n",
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
