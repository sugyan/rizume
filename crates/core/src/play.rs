//! Plays (docs/design.md, section 6.1): what a submitted play must pass to be
//! stored, how plays rank and who can watch their replays (6.3), and the
//! streaks a player's plays make (6.4).
//!
//! The Worker reads the puzzle and the player's dates from D1 and passes them
//! in, so the checks run natively in tests.

use std::collections::BTreeSet;

use serde::Deserialize;
use serde_json::Value;
use serde_json::value::RawValue;

use crate::Date;

/// The largest replay log a play may carry: its JSON, in bytes (6.1).
pub const MAX_LOG_BYTES: usize = 64 * 1024;

/// The largest request body `POST /api/plays` reads: a log at its limit, and
/// room for the rest of the play.
pub const MAX_BODY_BYTES: usize = MAX_LOG_BYTES + 16 * 1024;

/// How many days before today the streak looks (6.4) on the pages that show
/// only the streak. It caps the streak they can show, and bounds the rows they
/// read for it.
pub const STREAK_DAYS: i64 = 400;

/// How many days [`week`] goes over.
pub const WEEK_DAYS: i64 = 7;

/// A play as the browser submits it to `POST /api/plays`.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Submission {
    /// The puzzle's date, `YYYY-MM-DD`.
    pub date: String,
    /// The puzzle's genre, such as `skyscrapers`.
    pub genre: String,
    /// The puzzle's tier within the genre, such as `beginner`.
    pub tier: String,
    /// How long the play took, in milliseconds of timed play.
    pub time_ms: u32,
    /// How many hints the player asked for.
    pub hints_used: u32,
    /// How many times the player checked the board.
    pub checks_used: u32,
    /// The completed board, in the stored solution's JSON shape: for
    /// Skyscrapers, `{ n, cells }`, and for guchopa, the rows.
    pub final_board: Value,
    /// The replay log (6.2). It is stored as the browser wrote it, without
    /// being read.
    pub log: Box<RawValue>,
}

/// Why a play is refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Refusal {
    /// There is no daily puzzle with the play's date, genre and tier.
    NoSuchPuzzle,
    /// The puzzle's date hasn't begun yet.
    NotPublished,
    /// The final board isn't the puzzle's solution.
    WrongSolution,
    /// The time is below [`min_time_ms`] for the board.
    TooFast,
    /// The log is over [`MAX_LOG_BYTES`].
    LogTooLarge,
}

impl Submission {
    /// The puzzle's date, if the play names a date that has begun at
    /// `now_ms`. Checked before the puzzle is read.
    pub fn puzzle_date(&self, now_ms: i64) -> Result<Date, Refusal> {
        let date = Date::parse(&self.date).ok_or(Refusal::NoSuchPuzzle)?;
        if date > Date::at(now_ms) {
            return Err(Refusal::NotPublished);
        }
        Ok(date)
    }

    /// Checks the play against its puzzle: an `n`×`n` board whose stored
    /// solution is `solution`. The final board must be that solution, as a
    /// JSON value, so the check needs no code per genre.
    pub fn check(&self, n: u32, solution: &Value) -> Result<(), Refusal> {
        if self.log.get().len() > MAX_LOG_BYTES {
            return Err(Refusal::LogTooLarge);
        }
        if self.final_board != *solution {
            return Err(Refusal::WrongSolution);
        }
        if self.time_ms < min_time_ms(n) {
            return Err(Refusal::TooFast);
        }
        Ok(())
    }
}

/// The shortest time a play of an `n`×`n` board may take: 100 ms a cell.
/// Filling a cell takes at least one tap, most of them two, and a player
/// thinks as well, so the floor refuses only times no player could reach.
pub fn min_time_ms(n: u32) -> u32 {
    n * n * 100
}

/// Whether a play submitted at `now_ms` was played on its puzzle's `date`, in
/// the site's day. Only these plays are ranked and make streaks.
pub fn is_official(date: Date, now_ms: i64) -> bool {
    Date::at(now_ms) == date
}

/// The ranks of plays that took `times`, the fastest first: one more than how
/// many plays were faster, so plays with the same time share a rank.
pub fn ranks(times: &[u32]) -> Vec<usize> {
    let mut rank = 0;
    times
        .iter()
        .enumerate()
        .map(|(i, time)| {
            if i == 0 || times[i - 1] != *time {
                rank = i + 1;
            }
            rank
        })
        .collect()
}

/// What decides whether a visitor can watch the replay of a play.
#[derive(Clone, Copy, Debug)]
pub struct ReplayRequest {
    /// The date of the play's puzzle.
    pub date: Date,
    /// Whether the play is the visitor's own.
    pub mine: bool,
    /// Whether its player shows their replays to others (6.7).
    pub shown: bool,
    /// Whether the visitor has solved the puzzle too.
    pub solved: bool,
}

/// What a visitor gets who asks for a replay.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ReplayAccess {
    /// The replay.
    Open,
    /// Nothing yet, since it would give away a puzzle of today that they
    /// haven't solved.
    Unsolved,
    /// Nothing, since its player keeps their replays to themselves.
    Hidden,
}

impl ReplayRequest {
    /// Players can always watch their own replays. Others can watch the ones
    /// that are shown, once they have solved the puzzle or its date has ended.
    pub fn access(self, today: Date) -> ReplayAccess {
        if self.mine {
            ReplayAccess::Open
        } else if !self.shown {
            ReplayAccess::Hidden
        } else if self.solved || self.date < today {
            ReplayAccess::Open
        } else {
            ReplayAccess::Unsolved
        }
    }
}

/// Days in a row, up to `today`, with an official play. Today joins the
/// streak once it has one; until then, the streak ends yesterday and is
/// still alive. `dates` are the dates of the player's official plays, or of
/// those since [`STREAK_DAYS`] before today, in any order.
pub fn streak(dates: &[Date], today: Date) -> u32 {
    let played: BTreeSet<Date> = dates.iter().copied().collect();
    let mut date = if played.contains(&today) {
        today
    } else {
        today.add_days(-1)
    };
    let mut days = 0;
    while played.contains(&date) {
        days += 1;
        date = date.add_days(-1);
    }
    days
}

/// The most days in a row that ever had an official play. `dates` are the
/// dates of all of the player's official plays, in any order.
pub fn longest_streak(dates: &[Date]) -> u32 {
    let played: BTreeSet<Date> = dates.iter().copied().collect();
    let mut longest = 0;
    let mut days = 0;
    let mut next = None;
    for date in played {
        days = if next == Some(date) { days + 1 } else { 1 };
        longest = longest.max(days);
        next = Some(date.add_days(1));
    }
    longest
}

/// The last seven days, up to `today`, and whether each has an official play.
/// `dates` are the dates of the player's official plays, in any order.
pub fn week(dates: &[Date], today: Date) -> Vec<(Date, bool)> {
    (1 - WEEK_DAYS..=0)
        .map(|days| {
            let date = today.add_days(days);
            (date, dates.contains(&date))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const DAY_MS: i64 = 24 * 60 * 60 * 1000;

    fn date(text: &str) -> Date {
        Date::parse(text).unwrap()
    }

    fn submission(body: Value) -> Submission {
        serde_json::from_value(body).unwrap()
    }

    fn play(time_ms: u32, final_board: Value, log: &str) -> Submission {
        Submission {
            date: "2026-12-17".into(),
            genre: "skyscrapers".into(),
            tier: "beginner".into(),
            time_ms,
            hints_used: 0,
            checks_used: 0,
            final_board,
            log: RawValue::from_string(log.into()).unwrap(),
        }
    }

    fn solution() -> Value {
        json!({ "n": 4, "cells": [[1, 2, 3, 4], [2, 3, 4, 1], [3, 4, 1, 2], [4, 1, 2, 3]] })
    }

    #[test]
    fn submissions_read_the_browsers_json() {
        let play = submission(json!({
            "date": "2026-12-17",
            "genre": "skyscrapers",
            "tier": "beginner",
            "timeMs": 61_234,
            "hintsUsed": 1,
            "checksUsed": 2,
            "finalBoard": solution(),
            "log": { "v": 1, "events": [[0, "s", 0, 0]] },
        }));
        assert_eq!(play.time_ms, 61_234);
        assert_eq!(play.hints_used, 1);
        assert_eq!(play.checks_used, 2);
        assert_eq!(play.final_board, solution());
        let log: Value = serde_json::from_str(play.log.get()).unwrap();
        assert_eq!(log, json!({ "v": 1, "events": [[0, "s", 0, 0]] }));
    }

    #[test]
    fn the_log_is_kept_as_written() {
        let body = r#"{"date":"2026-12-17","genre":"skyscrapers","tier":"beginner",
            "timeMs":60000,"hintsUsed":0,"checksUsed":0,"finalBoard":{},
            "log":{ "v" : 1 ,"events":[ ]}}"#;
        let play: Submission = serde_json::from_str(body).unwrap();
        assert_eq!(play.log.get(), r#"{ "v" : 1 ,"events":[ ]}"#);
    }

    #[test]
    fn malformed_submissions_are_refused() {
        let good = json!({
            "date": "2026-12-17",
            "genre": "skyscrapers",
            "tier": "beginner",
            "timeMs": 60_000,
            "hintsUsed": 0,
            "checksUsed": 0,
            "finalBoard": {},
            "log": {},
        });
        assert!(serde_json::from_value::<Submission>(good.clone()).is_ok());
        for (field, value) in [
            ("timeMs", json!(-1)),
            ("timeMs", json!(1.5)),
            ("timeMs", json!("60000")),
            ("timeMs", json!(4_294_967_296_u64)),
            ("hintsUsed", json!(-1)),
            ("checksUsed", json!(null)),
            ("date", json!(20261217)),
        ] {
            let mut body = good.clone();
            body[field] = value;
            assert!(
                serde_json::from_value::<Submission>(body).is_err(),
                "{field}"
            );
        }
        for field in ["date", "timeMs", "finalBoard", "log"] {
            let mut body = good.clone();
            body.as_object_mut().unwrap().remove(field);
            assert!(
                serde_json::from_value::<Submission>(body).is_err(),
                "{field}"
            );
        }
    }

    #[test]
    fn a_play_names_a_date_that_has_begun() {
        let now = date("2026-12-17").starts_at() + 1;
        let mut play = play(60_000, solution(), "{}");
        assert_eq!(play.puzzle_date(now), Ok(date("2026-12-17")));
        play.date = "2026-12-16".into();
        assert_eq!(play.puzzle_date(now), Ok(date("2026-12-16")));
        play.date = "2026-12-18".into();
        assert_eq!(play.puzzle_date(now), Err(Refusal::NotPublished));
        assert_eq!(
            play.puzzle_date(date("2026-12-18").starts_at()),
            Ok(date("2026-12-18"))
        );
        for text in ["", "2026-12-32", "2026-12-7", "today", "2026-12-17T00:00"] {
            play.date = text.into();
            assert_eq!(play.puzzle_date(now), Err(Refusal::NoSuchPuzzle), "{text}");
        }
    }

    #[test]
    fn the_final_board_must_be_the_solution() {
        assert_eq!(play(60_000, solution(), "{}").check(4, &solution()), Ok(()));
        let mut wrong = solution();
        wrong["cells"][0][0] = json!(2);
        assert_eq!(
            play(60_000, wrong, "{}").check(4, &solution()),
            Err(Refusal::WrongSolution)
        );
        // A string where the solution has a number is another value.
        let mut strings = solution();
        strings["n"] = json!("4");
        assert_eq!(
            play(60_000, strings, "{}").check(4, &solution()),
            Err(Refusal::WrongSolution)
        );
        // Key order doesn't matter, as in any JSON object.
        let reordered: Value =
            serde_json::from_str(r#"{"cells":[[1,2,3,4],[2,3,4,1],[3,4,1,2],[4,1,2,3]],"n":4}"#)
                .unwrap();
        assert_eq!(play(60_000, reordered, "{}").check(4, &solution()), Ok(()));
    }

    #[test]
    fn a_play_takes_at_least_100_ms_a_cell() {
        assert_eq!(min_time_ms(4), 1_600);
        assert_eq!(min_time_ms(8), 6_400);
        assert_eq!(play(1_600, solution(), "{}").check(4, &solution()), Ok(()));
        assert_eq!(
            play(1_599, solution(), "{}").check(4, &solution()),
            Err(Refusal::TooFast)
        );
    }

    #[test]
    fn the_log_has_a_size_limit() {
        let fits = format!(r#""{}""#, "a".repeat(MAX_LOG_BYTES - 2));
        assert_eq!(
            play(60_000, solution(), &fits).check(4, &solution()),
            Ok(())
        );
        let over = format!(r#""{}""#, "a".repeat(MAX_LOG_BYTES - 1));
        assert_eq!(
            play(60_000, solution(), &over).check(4, &solution()),
            Err(Refusal::LogTooLarge)
        );
    }

    #[test]
    fn plays_on_their_own_date_are_official() {
        let day = date("2026-12-17");
        assert!(is_official(day, day.starts_at()));
        assert!(is_official(day, day.ends_at() - 1));
        assert!(!is_official(day, day.ends_at()));
        assert!(!is_official(day, day.ends_at() + 3 * DAY_MS));
    }

    #[test]
    fn ranks_count_the_faster_plays() {
        assert!(ranks(&[]).is_empty());
        assert_eq!(ranks(&[60_000]), [1]);
        assert_eq!(ranks(&[60_000, 60_001, 90_000]), [1, 2, 3]);
        // The same time shares a rank, and the next one skips it.
        assert_eq!(ranks(&[60_000, 60_000, 60_000, 90_000]), [1, 1, 1, 4]);
        assert_eq!(ranks(&[50_000, 60_000, 60_000, 90_000]), [1, 2, 2, 4]);
    }

    #[test]
    fn a_replay_opens_once_it_gives_nothing_away() {
        let day = date("2026-12-17");
        let request = ReplayRequest {
            date: day,
            mine: false,
            shown: true,
            solved: false,
        };
        assert_eq!(request.access(day), ReplayAccess::Unsolved);
        assert_eq!(request.access(day.add_days(1)), ReplayAccess::Open);
        let solved = ReplayRequest {
            solved: true,
            ..request
        };
        assert_eq!(solved.access(day), ReplayAccess::Open);
    }

    #[test]
    fn only_their_player_can_watch_hidden_replays() {
        let day = date("2026-12-17");
        for solved in [false, true] {
            for today in [day, day.add_days(1)] {
                let request = ReplayRequest {
                    date: day,
                    mine: false,
                    shown: false,
                    solved,
                };
                assert_eq!(request.access(today), ReplayAccess::Hidden);
                let mine = ReplayRequest {
                    mine: true,
                    ..request
                };
                assert_eq!(mine.access(today), ReplayAccess::Open);
            }
        }
    }

    #[test]
    fn a_streak_counts_days_in_a_row() {
        let today = date("2026-12-17");
        let days = |texts: &[&str]| texts.iter().map(|text| date(text)).collect::<Vec<_>>();
        assert_eq!(streak(&[], today), 0);
        assert_eq!(streak(&days(&["2026-12-17"]), today), 1);
        assert_eq!(
            streak(&days(&["2026-12-15", "2026-12-17", "2026-12-16"]), today),
            3
        );
        // Until today has a play, the streak runs through yesterday.
        assert_eq!(streak(&days(&["2026-12-16", "2026-12-15"]), today), 2);
        // A missed day ends it.
        assert_eq!(streak(&days(&["2026-12-15", "2026-12-14"]), today), 0);
        assert_eq!(
            streak(&days(&["2026-12-17", "2026-12-15", "2026-12-14"]), today),
            1
        );
        // Several plays on one day count once.
        assert_eq!(
            streak(&days(&["2026-12-17", "2026-12-17", "2026-12-16"]), today),
            2
        );
    }

    #[test]
    fn the_longest_streak_can_be_over() {
        let days = |texts: &[&str]| texts.iter().map(|text| date(text)).collect::<Vec<_>>();
        assert_eq!(longest_streak(&[]), 0);
        assert_eq!(longest_streak(&days(&["2026-12-17"])), 1);
        // Three days in a row across two months, then two, in any order and
        // with two plays on one of the days.
        assert_eq!(
            longest_streak(&days(&[
                "2026-12-17",
                "2026-11-30",
                "2026-12-16",
                "2026-12-02",
                "2026-12-01",
                "2026-12-02",
            ])),
            3
        );
        // The last days in a row count as much as the first ones.
        assert_eq!(
            longest_streak(&days(&["2026-12-10", "2026-12-16", "2026-12-17"])),
            2
        );
    }

    #[test]
    fn a_week_ends_today() {
        let today = date("2027-01-02");
        let dates = [
            date("2027-01-02"),
            date("2026-12-31"),
            date("2026-12-27"),
            // The day before the week.
            date("2026-12-26"),
        ];
        let expected = [
            ("2026-12-27", true),
            ("2026-12-28", false),
            ("2026-12-29", false),
            ("2026-12-30", false),
            ("2026-12-31", true),
            ("2027-01-01", false),
            ("2027-01-02", true),
        ];
        assert_eq!(
            week(&dates, today),
            expected.map(|(text, solved)| (date(text), solved))
        );
    }
}
