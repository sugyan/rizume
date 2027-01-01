//! Checking the puzzles that players' browsers made in free play, before other
//! players get them (docs/design.md, section 3.4).

use std::collections::BTreeMap;
use std::fmt::Write;

use guchopa_core::Hands;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::{Engines, guchopa, skyscrapers, sql_text, zebra_loop};

/// How many puzzles one run checks. Their statements have to fit into the 100 KB
/// that D1 takes, and the rows written into its daily limit (section 11), also
/// after a change to an engine, when all of its puzzles are due again.
const MAX_PUZZLES: usize = 1000;

/// A row of `free_puzzles` (migrations/0016_free_play.sql).
#[derive(Deserialize)]
struct Row {
    id: String,
    genre: String,
    n: u8,
    puzzle: String,
    solution: String,
}

/// What `wrangler d1 execute --json` prints for each statement.
#[derive(Deserialize)]
struct Answer {
    results: Vec<Row>,
}

/// The query for the puzzles that are due for a check, the new ones first: those
/// that had none yet, and those that had theirs from another commit of the
/// engine, which may rate them differently. In one line.
pub fn query(engines: &Engines) -> String {
    let mut due = "checked_rev IS NULL".to_owned();
    for (genre, rev) in engines.by_genre() {
        let (genre, rev) = (sql_text(genre), sql_text(rev));
        write!(due, " OR (genre = {genre} AND checked_rev <> {rev})").expect("a string takes it");
    }
    format!(
        "SELECT id, genre, n, puzzle, solution FROM free_puzzles \
         WHERE {due} ORDER BY checked_rev IS NOT NULL, created_at LIMIT {MAX_PUZZLES}"
    )
}

/// Checks the puzzles in `answers`, which `query` gave, and returns the SQL that
/// stores what came of it, and a summary. That one names no puzzle and doesn't say
/// how many there are: everyone can read it in the workflow's log, and how much
/// people play is for the owner alone (section 6.8).
///
/// A puzzle that isn't fit for other players has no difficulty from then on, and
/// they only get puzzles that have one.
pub fn check(answers: &str, engines: &Engines) -> Result<(String, String), String> {
    let answers: Vec<Answer> =
        serde_json::from_str(answers).map_err(|e| format!("not wrangler's output: {e}"))?;
    let rows: Vec<Row> = answers.into_iter().flat_map(|a| a.results).collect();

    // One statement for all puzzles with the same outcome.
    let mut outcomes = BTreeMap::<(&str, Option<String>), Vec<String>>::new();
    let mut unfit = false;
    for row in &rows {
        let Some((_, rev)) = engines
            .by_genre()
            .into_iter()
            .find(|(genre, _)| *genre == row.genre)
        else {
            return Err(format!("no engine for the genre {:?}", row.genre));
        };
        let difficulty = rate(row);
        unfit |= difficulty.is_none();
        outcomes
            .entry((rev, difficulty))
            .or_default()
            .push(sql_text(&row.id));
    }
    let sql = outcomes
        .into_iter()
        .map(|((rev, difficulty), ids)| {
            format!(
                "UPDATE free_puzzles SET difficulty = {}, checked_rev = {} WHERE id IN ({});\n",
                difficulty.map_or("NULL".into(), |difficulty| sql_text(&difficulty)),
                sql_text(rev),
                ids.join(", ")
            )
        })
        .collect();
    let mut summary = "checked the puzzles of free play that were due".to_owned();
    if unfit {
        summary += "; some of them aren't fit for other players";
    }
    if rows.len() == MAX_PUZZLES {
        summary += "; the next run goes on with the rest";
    }
    Ok((sql, summary))
}

/// The engine's rating of a puzzle, or `None` if it isn't a puzzle of its genre
/// and size whose only solution is the stored one, or if the engine can't solve
/// it by logic.
fn rate(row: &Row) -> Option<String> {
    let puzzle: Value = serde_json::from_str(&row.puzzle).ok()?;
    let solution: Value = serde_json::from_str(&row.solution).ok()?;
    match row.genre.as_str() {
        "skyscrapers" => skyscrapers::rate(row.n, &puzzle, &solution),
        "guchopa-2" => guchopa::rate(Hands::Two, row.n, &puzzle, &solution),
        "guchopa-3" => guchopa::rate(Hands::Three, row.n, &puzzle, &solution),
        "zebra-loop" => zebra_loop::rate(row.n, &puzzle, &solution),
        _ => None,
    }
}

/// Reads an engine's value from its JSON, if that is as the engine writes it.
/// Otherwise one puzzle could have many forms, each with an id of its own.
pub fn read<T: DeserializeOwned + Serialize>(json: &Value) -> Option<T> {
    let value = T::deserialize(json).ok()?;
    is_json_of(json, &value).then_some(value)
}

/// Whether the engine writes `value` as `json`.
pub fn is_json_of<T: Serialize>(json: &Value, value: &T) -> bool {
    serde_json::to_value(value).is_ok_and(|written| written == *json)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::Generated;
    use crate::tiers::Tiers;
    use daily_core::free::MAX_BODY_BYTES;
    use guchopa_core::Rules;
    use guchopa_generator::{GeneratorParams, Style, generate_seeded};
    use rand::SeedableRng;
    use rand_chacha::ChaCha20Rng;
    use serde_json::json;

    fn engines() -> Engines {
        Engines {
            skyscrapers: "1".repeat(40),
            guchopa: "2".repeat(40),
            zebra_loop: "3".repeat(40),
        }
    }

    /// A puzzle of each genre, as its tier in the middle has it.
    fn puzzles() -> Vec<(&'static str, u8, Generated)> {
        let tiers = Tiers::load().unwrap();
        let mut rng = ChaCha20Rng::seed_from_u64(20270101);
        let tier = "intermediate";
        vec![
            (
                "skyscrapers",
                tiers.skyscrapers[tier].n,
                skyscrapers::generate_puzzle(&tiers.skyscrapers[tier], &mut rng).unwrap(),
            ),
            (
                "guchopa-2",
                tiers.guchopa_2[tier].n,
                guchopa::generate_puzzle(Hands::Two, &tiers.guchopa_2[tier], &mut rng).unwrap(),
            ),
            (
                "guchopa-3",
                tiers.guchopa_3[tier].n,
                guchopa::generate_puzzle(Hands::Three, &tiers.guchopa_3[tier], &mut rng).unwrap(),
            ),
            (
                "zebra-loop",
                tiers.zebra_loop[tier].n,
                zebra_loop::generate_puzzle(&tiers.zebra_loop[tier], &mut rng).unwrap(),
            ),
        ]
    }

    fn row(genre: &str, n: u8, generated: &Generated) -> Row {
        Row {
            id: genre.into(),
            genre: genre.into(),
            n,
            puzzle: generated.puzzle.clone(),
            solution: generated.solution.clone(),
        }
    }

    #[test]
    fn a_good_puzzle_keeps_its_difficulty() {
        for (genre, n, generated) in puzzles() {
            let rating = rate(&row(genre, n, &generated));
            assert_eq!(rating.as_ref(), Some(&generated.difficulty), "{genre}");
        }
    }

    #[test]
    fn a_puzzle_has_to_be_what_it_says() {
        let puzzles = puzzles();
        for (i, (genre, n, generated)) in puzzles.iter().enumerate() {
            let good = row(genre, *n, generated);
            assert!(rate(&good).is_some());
            let other = &puzzles[(i + 1) % puzzles.len()];
            let mut spaced: Value = serde_json::from_str(&good.puzzle).unwrap();
            spaced["extra"] = json!(1);
            for bad in [
                // Another size, and the solution and the genre of another puzzle.
                Row {
                    n: n + 1,
                    ..row(genre, *n, generated)
                },
                Row {
                    solution: other.2.solution.clone(),
                    ..row(genre, *n, generated)
                },
                row(other.0, *n, generated),
                // What isn't a puzzle at all, or isn't written as the engine does.
                Row {
                    puzzle: "{}".into(),
                    ..row(genre, *n, generated)
                },
                Row {
                    puzzle: "".into(),
                    ..row(genre, *n, generated)
                },
                Row {
                    puzzle: spaced.to_string(),
                    ..row(genre, *n, generated)
                },
            ] {
                assert_eq!(rate(&bad), None, "{genre}: {}", bad.puzzle);
            }
        }
    }

    /// A puzzle without the clues in the parts of its JSON that `path` names.
    fn without_clues(genre: &str, n: u8, generated: &Generated, path: &[&str]) -> Row {
        let mut puzzle: Value = serde_json::from_str(&generated.puzzle).unwrap();
        for part in path {
            let clues = puzzle.pointer_mut(part).unwrap();
            fn clear(value: &mut Value) {
                match value {
                    Value::Array(values) => values.iter_mut().for_each(clear),
                    value => *value = Value::Null,
                }
            }
            clear(clues);
        }
        Row {
            puzzle: puzzle.to_string(),
            ..row(genre, n, generated)
        }
    }

    #[test]
    fn a_puzzle_has_to_have_one_solution() {
        let parts: [(&str, &[&str]); 4] = [
            ("skyscrapers", &["/clues/top", "/clues/left"]),
            ("guchopa-2", &["/givens"]),
            ("guchopa-3", &["/givens"]),
            ("zebra-loop", &["/vertical", "/horizontal"]),
        ];
        for ((genre, n, generated), (_, path)) in puzzles().iter().zip(parts) {
            let bare = without_clues(genre, *n, generated, path);
            assert_ne!(bare.puzzle, generated.puzzle, "{genre}");
            assert_eq!(rate(&bare), None, "{genre}");
        }
    }

    #[test]
    fn the_query_asks_for_new_and_outdated_puzzles() {
        let query = query(&engines());
        assert!(query.starts_with(
            "SELECT id, genre, n, puzzle, solution FROM free_puzzles \
             WHERE checked_rev IS NULL \
             OR (genre = 'skyscrapers' AND checked_rev <> '1111"
        ));
        for genre in ["guchopa-2", "guchopa-3", "zebra-loop"] {
            assert!(
                query.contains(&format!("OR (genre = '{genre}' AND")),
                "{genre}"
            );
        }
        assert!(!query.contains('\n'));
    }

    #[test]
    fn writes_one_statement_for_each_outcome() {
        let puzzles = puzzles();
        let (_, n, generated) = &puzzles[0];
        let result = |id: &str, n: u8| {
            json!({
                "id": id, "genre": "skyscrapers", "n": n,
                "puzzle": generated.puzzle, "solution": generated.solution,
            })
        };
        let answers = json!([
            { "results": [result("a", *n), result("b", 9), result("c", *n)], "success": true },
        ]);
        let (sql, summary) = check(&answers.to_string(), &engines()).unwrap();
        let rev = "1".repeat(40);
        assert_eq!(
            sql,
            format!(
                "UPDATE free_puzzles SET difficulty = NULL, checked_rev = '{rev}' \
                 WHERE id IN ('b');\n\
                 UPDATE free_puzzles SET difficulty = 'hard', checked_rev = '{rev}' \
                 WHERE id IN ('a', 'c');\n"
            )
        );
        assert_eq!(
            summary,
            "checked the puzzles of free play that were due; \
             some of them aren't fit for other players"
        );
    }

    #[test]
    fn nothing_to_check_is_fine() {
        let (sql, _) = check(r#"[{ "results": [], "success": true }]"#, &engines()).unwrap();
        assert_eq!(sql, "");
        assert!(check("Error: no such table", &engines()).is_err());
    }

    /// The limits on what the Worker and D1 take.
    #[test]
    fn the_largest_requests_fit() {
        // A 12×12 board of Guchopa 2 with the most signs has the longest JSON.
        let params = GeneratorParams {
            style: Style::SignHeavy,
            ..GeneratorParams::new(Rules { hands: Hands::Two }, 12)
        };
        let largest = generate_seeded(1, &params).unwrap();
        let body = json!({
            "genre": "guchopa-2",
            "n": 12,
            "style": "sign-heavy",
            "difficulty": "medium",
            "puzzle": largest.puzzle,
            "timeMs": u32::MAX,
            "hintsUsed": u32::MAX,
            "checksUsed": u32::MAX,
            "finalBoard": largest.solution,
        })
        .to_string();
        assert!(body.len() > 2_500);
        assert!(body.len() * 5 / 4 < MAX_BODY_BYTES, "{}", body.len());

        let ids = vec![sql_text(&"0".repeat(32)); MAX_PUZZLES].join(", ");
        assert!(ids.len() < 90_000, "{}", ids.len());
    }
}
