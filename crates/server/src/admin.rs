//! How the site is used, for its owner (docs/design.md, section 6.8):
//! `GET /api/admin/stats`.

use daily_core::Date;
use daily_core::stats::{DAYS, Group, Players, WEEK, median};
use serde::Deserialize;
use serde_json::json;
use worker::{D1Database, Env, Response, Result};

use crate::session::Visitor;
use crate::{error, private_json, rows, users};

/// The steps in which times are counted for their median, in milliseconds.
const TIME_STEP_MS: u32 = 5000;

/// The plays of one genre and tier whose times fall in the same step.
#[derive(Deserialize)]
struct TimesRow {
    genre: String,
    tier: String,
    /// The time, in steps of `TIME_STEP_MS`.
    step: u32,
    plays: u32,
    /// How many of them used a hint or a check.
    helped: u32,
}

/// `GET /api/admin/stats`: how many people solved daily puzzles on each of
/// the last 30 days, and which puzzles they solved in the last 7. Whoever isn't
/// an admin gets the answer of a path that doesn't exist.
pub async fn stats(env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    let db = env.d1("DB")?;
    if !is_admin(env, &db, visitor).await? {
        return error(404, "not_found", "No such endpoint");
    }

    let today = Date::at(now_ms);
    let first = today.add_days(1 - i64::from(DAYS));
    let week = today.add_days(1 - i64::from(WEEK));
    let starts_at = |date: Date| (date.starts_at() as f64).into();
    let results = db
        .batch(vec![
            // Reads the plays of the days covered from `plays_created` once,
            // and then once more to put each player's together. After that it
            // reads two rows for each player. `<<` takes the whole part of the
            // number of days.
            db.prepare(
                "SELECT days, is_new, logged_in, count(*) AS players, sum(plays) AS plays, \
                 sum(week_plays) AS week_plays, sum(today_plays) AS today_plays \
                 FROM (\
                 SELECT days, plays, week_plays, today_plays, \
                 users.created_at >= ?1 AS is_new, \
                 EXISTS (SELECT 1 FROM identities WHERE user_id = users.id) AS logged_in \
                 FROM (\
                 SELECT user_id, count(*) AS plays, \
                 sum(DISTINCT 1 << ((created_at - ?1) / 86400000)) AS days, \
                 sum(created_at >= ?2) AS week_plays, sum(created_at >= ?3) AS today_plays \
                 FROM plays WHERE created_at >= ?1 GROUP BY user_id\
                 ) AS player JOIN users ON users.id = player.user_id\
                 ) GROUP BY days, is_new, logged_in",
            )
            .bind(&[starts_at(first), starts_at(week), starts_at(today)])?,
            // Reads the week's plays from the same index, twice as well. D1
            // binds a number as a real one, so the division needs the cast.
            db.prepare(
                "SELECT genre, tier, CAST(time_ms / ?2 AS INTEGER) AS step, count(*) AS plays, \
                 sum(help > 0) AS helped \
                 FROM plays WHERE created_at >= ?1 \
                 GROUP BY genre, tier, step ORDER BY genre, tier, step",
            )
            .bind(&[starts_at(week), TIME_STEP_MS.into()])?,
        ])
        .await?;

    let groups: Vec<Group> = rows(&results, 0)?;
    let times: Vec<TimesRow> = rows(&results, 1)?;
    let puzzles: Vec<_> = times
        .chunk_by(|a, b| (&a.genre, &a.tier) == (&b.genre, &b.tier))
        .map(|rows| {
            let steps: Vec<_> = rows.iter().map(|row| (row.step, row.plays)).collect();
            json!({
                "genre": rows[0].genre,
                "tier": rows[0].tier,
                "plays": rows.iter().map(|row| row.plays).sum::<u32>(),
                "helped": rows.iter().map(|row| row.helped).sum::<u32>(),
                "medianMs": median(&steps).map(|step| step * TIME_STEP_MS),
            })
        })
        .collect();
    private_json(
        &json!({
            "from": first.to_string(),
            "to": today.to_string(),
            "players": Players::of(&groups),
            "puzzles": puzzles,
        }),
        200,
    )
}

/// Whether the visitor is logged in with one of the accounts in `ADMIN_DIDS`,
/// which has their DIDs with spaces between them. Without it, nobody is an
/// admin. Reads a row for each identity of the visitor.
async fn is_admin(env: &Env, db: &D1Database, visitor: &Visitor) -> Result<bool> {
    let Ok(admins) = env.var("ADMIN_DIDS") else {
        return Ok(false);
    };
    if visitor.is_new() {
        return Ok(false);
    }
    let admins = admins.to_string();
    let identities = users::identities(db, visitor.uid()).await?;
    Ok(identities.iter().any(|identity| {
        identity.provider == users::ATPROTO
            && admins.split_whitespace().any(|did| did == identity.subject)
    }))
}
