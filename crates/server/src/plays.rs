//! Plays (docs/design.md, sections 6.1 and 6.4): `POST /api/plays`,
//! `GET /api/me/plays`, `GET /api/me/records` and `GET /api/me/daily/{date}`,
//! and moving an anonymous user's plays when the browser logs in to another
//! user (4.4). daily-core checks the plays and counts the streaks; this module
//! reads and writes the `plays` and `play_logs` tables.

use std::collections::BTreeMap;

use daily_core::Date;
use daily_core::play::{self, MAX_BODY_BYTES, Refusal, STREAK_DAYS, Submission};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use worker::{D1Database, D1PreparedStatement, Env, Request, Response, Result};

use crate::session::{self, Visitor};
use crate::{date_param, error, private_json, rows};

/// How many plays `GET /api/me/plays` lists.
const HISTORY_LIMIT: u32 = 100;

/// How many days with plays a player's records list, the latest ones.
const RECORDS_DAYS: u32 = 30;

/// The columns of `plays` that the API serves, in `PlayRow`'s order.
pub const PLAY_COLUMNS: &str =
    "id, date, genre, tier, n, time_ms, hints_used, checks_used, official, created_at";

/// A row of `plays`, as the API serves it.
#[derive(Deserialize)]
pub struct PlayRow {
    id: String,
    date: String,
    genre: String,
    tier: String,
    n: u32,
    time_ms: u32,
    hints_used: u32,
    checks_used: u32,
    official: u8,
    created_at: i64,
}

impl PlayRow {
    /// The date of the play's puzzle.
    pub fn date(&self) -> Result<Date> {
        Date::parse(&self.date)
            .ok_or_else(|| worker::Error::RustError("a play has a malformed date".into()))
    }

    /// The play in the API's shape, for others than its player. It leaves out
    /// when it was submitted, which would tell when the player is up (6.7).
    pub fn to_public_json(&self) -> Value {
        json!({
            "id": self.id,
            "date": self.date,
            "genre": self.genre,
            "tier": self.tier,
            "n": self.n,
            "timeMs": self.time_ms,
            "hintsUsed": self.hints_used,
            "checksUsed": self.checks_used,
            "official": self.official == 1,
        })
    }

    /// The play in the API's shape, for its player.
    fn to_json(&self) -> Value {
        let mut play = self.to_public_json();
        play["createdAt"] = self.created_at.into();
        play
    }
}

/// The columns of `daily_puzzles` that a play is checked against.
#[derive(Deserialize)]
struct PuzzleRow {
    n: u32,
    solution: String,
}

/// A date with one of the user's official plays.
#[derive(Deserialize)]
struct DateRow {
    date: String,
}

/// A date with plays of the user.
#[derive(Deserialize)]
struct SolvedRow {
    date: String,
    /// 1 if any of the plays is official.
    official: u8,
    /// The puzzles they solved, as `{genre}/{tier}`, with commas between them.
    puzzles: String,
}

/// How many puzzles of free play the user solved in a genre.
#[derive(Deserialize, Serialize)]
struct FreeRow {
    genre: String,
    solved: u32,
}

/// A player's records, as `/me` shows them to the player and `/players/{id}`
/// to everyone (6.4 and 6.7).
#[derive(Default)]
pub struct Records {
    /// The plays of the latest days, newest first.
    plays: Vec<PlayRow>,
    /// Every date with a play.
    solved: Vec<SolvedRow>,
    /// Every genre with a play in free play.
    free: Vec<FreeRow>,
}

impl Records {
    /// Reads the records of `user` from the `UNIQUE` index on (user_id, date,
    /// genre, tier). The second statement goes over all of the user's plays,
    /// for the streaks and the totals at once, so that each is read only once
    /// (section 11). Free play has its totals in a table of their own.
    pub async fn read(db: &D1Database, user: &str) -> Result<Self> {
        let results = db
            .batch(vec![
                db.prepare(format!(
                    "SELECT {PLAY_COLUMNS} FROM plays \
                     WHERE user_id = ?1 AND date >= (SELECT min(date) FROM \
                     (SELECT DISTINCT date FROM plays WHERE user_id = ?1 \
                     ORDER BY date DESC LIMIT {RECORDS_DAYS})) \
                     ORDER BY date DESC, genre DESC, tier DESC"
                ))
                .bind(&[user.into()])?,
                db.prepare(
                    "SELECT date, max(official) AS official, \
                     group_concat(genre || '/' || tier) AS puzzles \
                     FROM plays WHERE user_id = ?1 GROUP BY date",
                )
                .bind(&[user.into()])?,
                db.prepare("SELECT genre, solved FROM free_totals WHERE user_id = ?1")
                    .bind(&[user.into()])?,
            ])
            .await?;
        Ok(Self {
            plays: rows(&results, 0)?,
            solved: rows(&results, 1)?,
            free: rows(&results, 2)?,
        })
    }

    /// The records in the API's shape. Its plays are as others see them.
    pub fn to_json(&self, today: Date) -> Value {
        let dates: Vec<Date> = self
            .solved
            .iter()
            .filter(|row| row.official == 1)
            .filter_map(|row| Date::parse(&row.date))
            .collect();
        let mut totals = BTreeMap::<(&str, &str), u32>::new();
        for puzzle in self.solved.iter().flat_map(|row| row.puzzles.split(',')) {
            if let Some(puzzle) = puzzle.split_once('/') {
                *totals.entry(puzzle).or_default() += 1;
            }
        }
        let totals = totals.into_iter().map(
            |((genre, tier), solved)| json!({ "genre": genre, "tier": tier, "solved": solved }),
        );
        json!({
            "streak": play::streak(&dates, today),
            "longestStreak": play::longest_streak(&dates),
            "totals": totals.collect::<Vec<_>>(),
            "free": self.free,
            "plays": self.plays.iter().map(PlayRow::to_public_json).collect::<Vec<_>>(),
        })
    }
}

/// `POST /api/plays` (6.1): stores a completed play, unless the visitor
/// already has one for the puzzle, since the first completion stands. Answers
/// 201 with the new play, or 200 with the earlier one, and either way the
/// visitor's streak. A visitor's first play creates their `users` row.
pub async fn submit(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    now_ms: i64,
) -> Result<Response> {
    // Browsers send the length of a string body, so a longer body is refused
    // before it is read into memory.
    let length = req.headers().get("Content-Length")?;
    match length.and_then(|length| length.parse::<usize>().ok()) {
        None => return error(411, "length_required", "Content-Length is required"),
        Some(length) if length > MAX_BODY_BYTES => return refused(Refusal::LogTooLarge),
        Some(_) => {}
    }
    let body = req.text().await?;
    if body.len() > MAX_BODY_BYTES {
        return refused(Refusal::LogTooLarge);
    }
    let Ok(submission) = serde_json::from_str::<Submission>(&body) else {
        return error(400, "bad_request", "Malformed play");
    };
    let date = match submission.puzzle_date(now_ms) {
        Ok(date) => date,
        Err(refusal) => return refused(refusal),
    };
    let date_text = date.to_string();

    let db = env.d1("DB")?;
    // Reads one row from the primary key (date, genre, tier).
    let puzzle: Option<PuzzleRow> = db
        .prepare(
            "SELECT n, solution FROM daily_puzzles \
             WHERE date = ?1 AND genre = ?2 AND tier = ?3",
        )
        .bind(&[
            date_text.as_str().into(),
            submission.genre.as_str().into(),
            submission.tier.as_str().into(),
        ])?
        .first(None)
        .await?;
    let Some(puzzle) = puzzle else {
        return refused(Refusal::NoSuchPuzzle);
    };
    let solution: Value = serde_json::from_str(&puzzle.solution)?;
    if let Err(refusal) = submission.check(puzzle.n, &solution) {
        return refused(refusal);
    }

    let id = session::new_id()?;
    let user = visitor.uid();
    let official = play::is_official(date, now_ms);
    let today = Date::at(now_ms);
    let puzzle_key = [
        user.into(),
        date_text.as_str().into(),
        submission.genre.as_str().into(),
        submission.tier.as_str().into(),
    ];
    let results = db
        .batch(vec![
            db.prepare(
                "INSERT INTO users (id, created_at, updated_at) VALUES (?1, ?2, ?2) \
                 ON CONFLICT (id) DO NOTHING",
            )
            .bind(&[user.into(), (now_ms as f64).into()])?,
            db.prepare(
                "INSERT INTO plays (id, user_id, date, genre, tier, n, time_ms, \
                 hints_used, checks_used, official, created_at) \
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11) \
                 ON CONFLICT (user_id, date, genre, tier) DO NOTHING",
            )
            .bind(&[
                id.as_str().into(),
                user.into(),
                date_text.as_str().into(),
                submission.genre.as_str().into(),
                submission.tier.as_str().into(),
                f64::from(puzzle.n).into(),
                f64::from(submission.time_ms).into(),
                f64::from(submission.hints_used).into(),
                f64::from(submission.checks_used).into(),
                f64::from(u8::from(official)).into(),
                (now_ms as f64).into(),
            ])?,
            // The id is new, so the play exists only if the insert above
            // stored it, and only then does its log go in.
            db.prepare(
                "INSERT INTO play_logs (play_id, log) \
                 SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM plays WHERE id = ?1)",
            )
            .bind(&[id.as_str().into(), submission.log.get().into()])?,
            db.prepare(format!(
                "SELECT {PLAY_COLUMNS} FROM plays \
                 WHERE user_id = ?1 AND date = ?2 AND genre = ?3 AND tier = ?4"
            ))
            .bind(&puzzle_key)?,
            streak_dates(&db, user, today)?,
        ])
        .await?;

    let play: PlayRow = rows(&results, 3)?
        .pop()
        .ok_or_else(|| worker::Error::RustError("the play was not stored".into()))?;
    let streak = streak(&rows(&results, 4)?, today);
    private_json(
        &json!({ "play": play.to_json(), "streak": streak }),
        if play.id == id { 201 } else { 200 },
    )
}

/// `GET /api/me/plays`: the visitor's latest plays, newest first, and their
/// streak (6.4). With `from` and `to`, it lists instead all their plays of
/// the puzzles from one date to the other, which the archive shows (3.3).
pub async fn history(req: &Request, env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    let url = req.url()?;
    let dates = match (date_param(&url, "from"), date_param(&url, "to")) {
        (Ok(None), Ok(None)) => None,
        (Ok(Some(from)), Ok(Some(to))) => Some((from, to)),
        _ => {
            return error(
                400,
                "bad_request",
                "`from` and `to` must both be dates, YYYY-MM-DD",
            );
        }
    };
    if visitor.is_new() {
        return private_json(&json!({ "plays": [], "streak": 0 }), 200);
    }
    let db = env.d1("DB")?;
    let user = visitor.uid();
    let today = Date::at(now_ms);
    // Either way, it reads the `UNIQUE` index on (user_id, date, genre, tier)
    // backwards.
    let plays_query = match dates {
        None => db
            .prepare(format!(
                "SELECT {PLAY_COLUMNS} FROM plays WHERE user_id = ?1 \
                 ORDER BY date DESC, genre DESC, tier DESC LIMIT {HISTORY_LIMIT}"
            ))
            .bind(&[user.into()])?,
        Some((from, to)) => db
            .prepare(format!(
                "SELECT {PLAY_COLUMNS} FROM plays \
                 WHERE user_id = ?1 AND date >= ?2 AND date <= ?3 \
                 ORDER BY date DESC, genre DESC, tier DESC"
            ))
            .bind(&[user.into(), from.to_string().into(), to.to_string().into()])?,
    };
    let results = db
        .batch(vec![plays_query, streak_dates(&db, user, today)?])
        .await?;
    let plays = plays_json(&rows(&results, 0)?);
    let streak = streak(&rows(&results, 1)?, today);
    private_json(&json!({ "plays": plays, "streak": streak }), 200)
}

/// `GET /api/me/records`: the visitor's records, for `/me`.
pub async fn my_records(env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    let records = if visitor.is_new() {
        Records::default()
    } else {
        Records::read(&env.d1("DB")?, visitor.uid()).await?
    };
    private_json(&records.to_json(Date::at(now_ms)), 200)
}

/// `GET /api/me/daily/{date}`: the visitor's plays of a date's puzzles, and
/// their streak, which the day's pages show.
pub async fn day(env: &Env, visitor: &Visitor, date: Date, now_ms: i64) -> Result<Response> {
    let today = Date::at(now_ms);
    if date > today {
        return error(404, "not_published", "This date's puzzles are not out yet");
    }
    let date_text = date.to_string();
    if visitor.is_new() {
        return private_json(&json!({ "date": date_text, "plays": [], "streak": 0 }), 200);
    }
    let db = env.d1("DB")?;
    let results = db
        .batch(vec![
            db.prepare(format!(
                "SELECT {PLAY_COLUMNS} FROM plays WHERE user_id = ?1 AND date = ?2 \
                 ORDER BY genre, tier"
            ))
            .bind(&[visitor.uid().into(), date_text.as_str().into()])?,
            streak_dates(&db, visitor.uid(), today)?,
        ])
        .await?;
    let plays = plays_json(&rows(&results, 0)?);
    let streak = streak(&rows(&results, 1)?, today);
    private_json(
        &json!({ "date": date_text, "plays": plays, "streak": streak }),
        200,
    )
}

/// Moves the plays of `from`, a user who never logged in, to `to`, when the
/// browser logs in to `to` (4.4), free play's included. A play of a puzzle that
/// `to` has played too is dropped with its log. What `from` chose about replays
/// goes along if `to` hasn't chosen (6.7), and so do their visits and starts, or
/// the owner's page would count them as another person (6.8). Then `from`'s row
/// goes, which nothing refers to any more.
pub async fn merge(db: &D1Database, from: &str, to: &str) -> Result<()> {
    let users = [from.into(), to.into()];
    db.batch(vec![
        db.prepare(
            "DELETE FROM play_logs WHERE play_id IN (\
             SELECT mine.id FROM plays AS mine JOIN plays AS theirs \
             ON theirs.user_id = ?2 AND theirs.date = mine.date \
             AND theirs.genre = mine.genre AND theirs.tier = mine.tier \
             WHERE mine.user_id = ?1)",
        )
        .bind(&users)?,
        db.prepare(
            "DELETE FROM plays WHERE user_id = ?1 AND EXISTS (\
             SELECT 1 FROM plays AS theirs WHERE theirs.user_id = ?2 \
             AND theirs.date = plays.date AND theirs.genre = plays.genre \
             AND theirs.tier = plays.tier)",
        )
        .bind(&users)?,
        db.prepare("UPDATE plays SET user_id = ?2 WHERE user_id = ?1")
            .bind(&users)?,
        db.prepare(
            "DELETE FROM free_plays WHERE user_id = ?1 AND puzzle_id IN \
             (SELECT puzzle_id FROM free_plays WHERE user_id = ?2)",
        )
        .bind(&users)?,
        db.prepare("UPDATE free_plays SET user_id = ?2 WHERE user_id = ?1")
            .bind(&users)?,
        // The totals are counted anew, for the genres that `from` played.
        db.prepare(
            "INSERT INTO free_totals (user_id, genre, solved, last_date, solved_on_last) \
             SELECT ?2, genre, \
             (SELECT count(*) FROM free_plays JOIN free_puzzles ON free_puzzles.id = puzzle_id \
             WHERE user_id = ?2 AND free_puzzles.genre = mine.genre), \
             last_date, solved_on_last \
             FROM free_totals AS mine WHERE user_id = ?1 \
             ON CONFLICT (user_id, genre) DO UPDATE SET solved = excluded.solved",
        )
        .bind(&users)?,
        db.prepare("DELETE FROM free_totals WHERE user_id = ?1")
            .bind(&[from.into()])?,
        db.prepare(
            "UPDATE users SET show_replays = \
             (SELECT show_replays FROM users WHERE id = ?1) \
             WHERE id = ?2 AND show_replays IS NULL",
        )
        .bind(&users)?,
        db.prepare("UPDATE OR REPLACE visits SET user_id = ?2 WHERE user_id = ?1")
            .bind(&users)?,
        db.prepare("UPDATE OR REPLACE starts SET user_id = ?2 WHERE user_id = ?1")
            .bind(&users)?,
        db.prepare("DELETE FROM users WHERE id = ?1")
            .bind(&[from.into()])?,
    ])
    .await?;
    Ok(())
}

/// The dates of `user`'s official plays since `STREAK_DAYS` before `today`,
/// from the `UNIQUE` index on (user_id, date, genre, tier).
fn streak_dates(db: &D1Database, user: &str, today: Date) -> Result<D1PreparedStatement> {
    db.prepare(
        "SELECT DISTINCT date FROM plays \
         WHERE user_id = ?1 AND date >= ?2 AND official = 1",
    )
    .bind(&[user.into(), today.add_days(-STREAK_DAYS).to_string().into()])
}

/// The streak that `rows` from `streak_dates` make.
fn streak(rows: &[DateRow], today: Date) -> u32 {
    let dates: Vec<Date> = rows
        .iter()
        .filter_map(|row| Date::parse(&row.date))
        .collect();
    play::streak(&dates, today)
}

/// Plays in the API's shape, for their player.
fn plays_json(plays: &[PlayRow]) -> Vec<Value> {
    plays.iter().map(PlayRow::to_json).collect()
}

/// A response that refuses a play, by why.
pub fn refused(refusal: Refusal) -> Result<Response> {
    match refusal {
        Refusal::NoSuchPuzzle => error(404, "not_found", "No such puzzle"),
        Refusal::NotPublished => error(404, "not_published", "This date's puzzles are not out yet"),
        Refusal::WrongSolution => error(422, "wrong_solution", "The board is not the solution"),
        Refusal::TooFast => error(422, "too_fast", "Faster than the puzzle can be solved"),
        Refusal::LogTooLarge => error(413, "too_large", "The play is too large"),
        Refusal::LimitReached => error(429, "limit_reached", "No more is stored today"),
    }
}
