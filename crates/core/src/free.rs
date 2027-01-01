//! Free play (docs/design.md, section 3.4): the kinds of puzzles it has, the ids
//! of the stored ones, what a play must pass to be stored, and how much the site
//! stores in a day.

use serde::Deserialize;
use serde_json::Value;
use sha2::{Digest, Sha256};

use crate::new_id;
use crate::play::{Refusal, check_board};

/// The largest request body that carries a play, with its puzzle if that is
/// new. The largest puzzle there is, 12×12 in Guchopa 2, takes 2.7 KB with its
/// solution.
pub const MAX_BODY_BYTES: usize = 4 * 1024;

/// How many new puzzles the site stores in a day, for all players together.
pub const PUZZLES_A_DAY: u32 = 500;

/// How many plays the site stores in a day, for all players together.
pub const PLAYS_A_DAY: u32 = 5_000;

/// How many plays the site stores in a day for one player.
pub const PLAYS_A_DAY_EACH: u32 = 100;

/// The genres with free play.
const GENRES: [&str; 4] = ["skyscrapers", "zebra-loop", "guchopa-2", "guchopa-3"];

/// The kinds of clues that guchopa's puzzles can have, by its engine's names.
const STYLES: [&str; 3] = ["mixed", "sign-heavy", "classic"];

/// The difficulties of every genre, the easiest first.
pub const DIFFICULTIES: [&str; 5] = ["easy", "medium", "hard", "expert", "master"];

/// What a player picks in free play's form.
#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
pub struct Kind {
    /// The puzzle's genre, such as `skyscrapers`.
    pub genre: String,
    /// The board size.
    pub n: u32,
    /// The kind of clues, which only guchopa's puzzles have.
    pub style: Option<String>,
    /// How hard the puzzle is. `None` is any difficulty for a puzzle that a
    /// player asks for, and a puzzle that its engine can't rate.
    pub difficulty: Option<String>,
}

impl Kind {
    /// Whether free play has words for this kind. It doesn't say whether an
    /// engine makes such puzzles.
    pub fn is_known(&self) -> bool {
        let style_fits = match self.style.as_deref() {
            Some(style) => self.genre.starts_with("guchopa-") && STYLES.contains(&style),
            None => !self.genre.starts_with("guchopa-"),
        };
        GENRES.contains(&self.genre.as_str())
            && (2..=16).contains(&self.n)
            && style_fits
            && self
                .difficulty
                .as_deref()
                .is_none_or(|difficulty| DIFFICULTIES.contains(&difficulty))
    }
}

/// A play of free play, as the browser submits it.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Play {
    /// How long the play took, in milliseconds of timed play.
    pub time_ms: u32,
    /// How many hints the player asked for.
    pub hints_used: u32,
    /// How many times the player checked the board.
    pub checks_used: u32,
    /// The completed board, in the JSON shape of the engine's solution.
    pub final_board: Value,
}

impl Play {
    /// Checks the play against its puzzle: an `n`×`n` board whose stored
    /// solution is `solution`.
    pub fn check(&self, n: u32, solution: &Value) -> Result<(), Refusal> {
        check_board(n, solution, &self.final_board, self.time_ms)
    }
}

/// A puzzle that the player's browser made, with their play of it. The
/// completed board is its solution: the Worker can't tell, so daily-gen checks
/// it later.
#[derive(Debug, Deserialize)]
pub struct NewPuzzle {
    #[serde(flatten)]
    pub kind: Kind,
    /// The puzzle, in the engine's JSON shape.
    pub puzzle: Value,
    #[serde(flatten)]
    pub play: Play,
}

impl NewPuzzle {
    /// The id under which the site stores the puzzle.
    pub fn id(&self) -> String {
        puzzle_id(&self.kind.genre, &self.puzzle)
    }
}

/// The id of a puzzle of free play: the first 128 bits of the SHA-256 hash of its
/// genre and its JSON, without spaces and with the keys of each object in
/// order. So nobody can guess it, and the same puzzle has the same id whoever
/// solves it first.
pub fn puzzle_id(genre: &str, puzzle: &Value) -> String {
    let mut hash = Sha256::new();
    hash.update(genre);
    hash.update("\n");
    // serde_json keeps the keys of an object in order.
    hash.update(puzzle.to_string());
    let mut id = [0; 16];
    id.copy_from_slice(&hash.finalize()[..16]);
    new_id(id)
}

/// What the site has stored of free play so far on a day.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Deserialize)]
pub struct Stored {
    /// New puzzles, of all players.
    pub puzzles: u32,
    /// Plays of all players.
    pub plays: u32,
    /// Plays of the player who submits the next one.
    pub own: u32,
}

impl Stored {
    /// Whether the site still stores a play that day, together with its
    /// puzzle if it is a `new_puzzle`.
    pub fn has_room(self, new_puzzle: bool) -> bool {
        self.own < PLAYS_A_DAY_EACH
            && self.plays < PLAYS_A_DAY
            && !(new_puzzle && self.puzzles >= PUZZLES_A_DAY)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::is_id;
    use serde_json::json;

    fn kind(genre: &str, n: u32, style: Option<&str>, difficulty: Option<&str>) -> Kind {
        Kind {
            genre: genre.into(),
            n,
            style: style.map(Into::into),
            difficulty: difficulty.map(Into::into),
        }
    }

    /// A new puzzle as the browser submits it.
    fn body() -> Value {
        json!({
            "genre": "guchopa-2",
            "n": 4,
            "style": "mixed",
            "difficulty": "easy",
            "puzzle": { "rules": { "hands": 2 }, "size": 4 },
            "timeMs": 12_345,
            "hintsUsed": 1,
            "checksUsed": 2,
            "finalBoard": [[0, 1], [1, 0]],
        })
    }

    #[test]
    fn a_new_puzzle_comes_with_its_play() {
        let new: NewPuzzle = serde_json::from_value(body()).unwrap();
        assert_eq!(new.kind, kind("guchopa-2", 4, Some("mixed"), Some("easy")));
        assert_eq!(new.puzzle, body()["puzzle"]);
        assert_eq!(new.play.time_ms, 12_345);
        assert_eq!(new.play.hints_used, 1);
        assert_eq!(new.play.checks_used, 2);
        assert_eq!(new.play.final_board, json!([[0, 1], [1, 0]]));
        assert_eq!(new.id(), puzzle_id("guchopa-2", &body()["puzzle"]));
    }

    #[test]
    fn only_the_style_and_the_difficulty_can_be_missing() {
        for field in ["style", "difficulty"] {
            for missing in [Value::Null, json!("")] {
                let mut body = body();
                body[field] = missing.clone();
                let new: NewPuzzle = serde_json::from_value(body.clone()).unwrap();
                // Guchopa's puzzles all have a style.
                let known = field == "difficulty" && missing.is_null();
                assert_eq!(new.kind.is_known(), known, "{body}");
            }
        }
        for field in ["genre", "n", "puzzle", "timeMs", "hintsUsed", "finalBoard"] {
            let mut body = body();
            body.as_object_mut().unwrap().remove(field);
            assert!(
                serde_json::from_value::<NewPuzzle>(body).is_err(),
                "{field}"
            );
        }
        for (field, value) in [("n", json!("4")), ("timeMs", json!(-1))] {
            let mut body = body();
            body[field] = value;
            assert!(
                serde_json::from_value::<NewPuzzle>(body).is_err(),
                "{field}"
            );
        }
    }

    #[test]
    fn a_kind_has_known_words() {
        for known in [
            kind("skyscrapers", 8, None, Some("master")),
            kind("zebra-loop", 10, None, None),
            kind("guchopa-3", 9, Some("sign-heavy"), Some("medium")),
        ] {
            assert!(known.is_known(), "{known:?}");
        }
        for unknown in [
            kind("sudoku", 9, None, Some("easy")),
            kind("guchopa-4", 9, Some("mixed"), Some("easy")),
            kind("skyscrapers", 1, None, Some("easy")),
            kind("skyscrapers", 17, None, Some("easy")),
            kind("skyscrapers", 8, None, Some("Easy")),
            kind("skyscrapers", 8, None, Some("")),
            kind("skyscrapers", 8, Some("mixed"), Some("easy")),
            kind("guchopa-2", 8, None, Some("easy")),
            kind("guchopa-2", 8, Some("plain"), Some("easy")),
        ] {
            assert!(!unknown.is_known(), "{unknown:?}");
        }
    }

    #[test]
    fn a_puzzle_has_one_id() {
        let puzzle = json!({ "n": 4, "cells": [[null, 1]] });
        let id = puzzle_id("skyscrapers", &puzzle);
        // Every link of a stored puzzle has its id, so ids can never change.
        assert_eq!(id, "c1223bda42855701106a9c84bd4f7ae0");
        assert!(is_id(&id));
        let reordered: Value = serde_json::from_str(r#"{ "cells": [[null, 1]], "n": 4 }"#).unwrap();
        assert_eq!(puzzle_id("skyscrapers", &reordered), id);
        assert_ne!(puzzle_id("zebra-loop", &puzzle), id);
        assert_ne!(
            puzzle_id("skyscrapers", &json!({ "n": 4, "cells": [[null, 2]] })),
            id
        );
    }

    #[test]
    fn a_play_must_solve_its_puzzle() {
        let play = |time_ms| Play {
            time_ms,
            hints_used: 0,
            checks_used: 0,
            final_board: json!([[0, 1], [1, 0]]),
        };
        let solution = json!([[0, 1], [1, 0]]);
        assert_eq!(play(1_600).check(4, &solution), Ok(()));
        assert_eq!(play(1_599).check(4, &solution), Err(Refusal::TooFast));
        assert_eq!(
            play(1_600).check(4, &json!([[1, 0], [0, 1]])),
            Err(Refusal::WrongSolution)
        );
    }

    #[test]
    fn each_day_has_its_limits() {
        let none = Stored::default();
        assert!(none.has_room(true));
        assert!(none.has_room(false));
        let last = Stored {
            puzzles: PUZZLES_A_DAY - 1,
            plays: PLAYS_A_DAY - 1,
            own: PLAYS_A_DAY_EACH - 1,
        };
        assert!(last.has_room(true));
        // Without room for new puzzles, the stored ones can still get plays.
        let no_puzzles = Stored {
            puzzles: PUZZLES_A_DAY,
            ..last
        };
        assert!(!no_puzzles.has_room(true));
        assert!(no_puzzles.has_room(false));
        for full in [
            Stored {
                plays: PLAYS_A_DAY,
                ..last
            },
            Stored {
                own: PLAYS_A_DAY_EACH,
                ..last
            },
        ] {
            assert!(!full.has_room(true), "{full:?}");
            assert!(!full.has_room(false), "{full:?}");
        }
    }
}
