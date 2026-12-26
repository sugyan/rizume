//! How the site is used, for its owner (docs/design.md, section 6.8):
//! `GET /api/admin/stats`.

use daily_core::Date;
use daily_core::stats::{DAYS, Group, People, Players, SameDays, WEEK, median};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use worker::wasm_bindgen::JsValue;
use worker::{D1Database, D1PreparedStatement, Env, Response, Result};

use crate::session::Visitor;
use crate::{error, private_json, rows, users};

/// The steps in which times are counted for their median, in milliseconds.
const TIME_STEP_MS: u32 = 5000;

/// How many of the sites that visitors came from are listed.
const SITES_LIMIT: u32 = 20;

/// `GET /api/admin/stats`: how many people opened the site, started a daily
/// puzzle and solved one on each of the last 30 days, and which puzzles they
/// played and where they came from in the last 7. Whoever isn't an admin gets
/// the answer of a path that doesn't exist.
pub async fn stats(env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    let db = env.d1("DB")?;
    if !is_admin(env, &db, visitor).await? {
        return error(404, "not_found", "No such endpoint");
    }

    let today = Date::at(now_ms);
    let first = today.add_days(1 - i64::from(DAYS));
    let week = today.add_days(1 - i64::from(WEEK));
    let results = db
        .batch(vec![
            players(&db, first, week, today)?,
            times(&db, week)?,
            visitors(&db, first)?,
            starters(&db, first)?,
            // Reads the first row of `visits_date`.
            db.prepare("SELECT min(date) AS date FROM visits"),
            sites(&db, week)?,
            starts(&db, week)?,
        ])
        .await?;
    let since: Option<SinceRow> = rows(&results, 4)?.pop();
    private_json(
        &json!({
            "from": first.to_string(),
            "to": today.to_string(),
            "players": Players::of(&rows::<Group>(&results, 0)?),
            "visitors": People::of(&rows::<SameDays>(&results, 2)?),
            "starters": People::of(&rows::<SameDays>(&results, 3)?),
            "visitsSince": since.and_then(|since| since.date),
            "sites": rows::<SiteRow>(&results, 5)?,
            "puzzles": puzzles(&rows(&results, 1)?),
            "starts": rows::<StartsRow>(&results, 6)?,
        }),
        200,
    )
}

/// The players since `first`, as [`Group`]s. Reads their plays from
/// `plays_created` once, and then once more to put each player's together.
/// After that it reads two rows for each player. Left to itself, SQLite would
/// read every play there is instead, from an index that has them by player.
fn players(db: &D1Database, first: Date, week: Date, today: Date) -> Result<D1PreparedStatement> {
    // `<<` takes the whole part of the number of days.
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
         FROM plays INDEXED BY plays_created WHERE created_at >= ?1 GROUP BY user_id\
         ) AS player JOIN users ON users.id = player.user_id\
         ) GROUP BY days, is_new, logged_in",
    )
    .bind(&[start_of(first), start_of(week), start_of(today)])
}

/// The visitors since `first`, as [`SameDays`]. Reads their visits from
/// `visits_date`, and then once more to put each visitor's together. It names
/// the index as [`players`] does.
fn visitors(db: &D1Database, first: Date) -> Result<D1PreparedStatement> {
    db.prepare(
        "SELECT days, count(*) AS people FROM (\
         SELECT sum(1 << (julianday(date) - julianday(?1))) AS days \
         FROM visits INDEXED BY visits_date WHERE date >= ?1 GROUP BY user_id\
         ) GROUP BY days",
    )
    .bind(&[first.to_string().into()])
}

/// The visitors who started a puzzle since `first`, as [`SameDays`]. Reads
/// their starts from `starts_created`, as [`visitors`] does the visits.
fn starters(db: &D1Database, first: Date) -> Result<D1PreparedStatement> {
    db.prepare(
        "SELECT days, count(*) AS people FROM (\
         SELECT sum(DISTINCT 1 << ((created_at - ?1) / 86400000)) AS days \
         FROM starts INDEXED BY starts_created WHERE created_at >= ?1 GROUP BY user_id\
         ) GROUP BY days",
    )
    .bind(&[start_of(first)])
}

/// The first day with a visit, or none before there is one.
#[derive(Deserialize)]
struct SinceRow {
    date: Option<String>,
}

/// The visitors who came from one site.
#[derive(Deserialize, Serialize)]
struct SiteRow {
    /// `None` for those who followed no link, or whose browser didn't say.
    site: Option<String>,
    visitors: u32,
    /// How many of them solved a puzzle of these days.
    players: u32,
}

/// The sites that visitors came from since `week`, as [`SiteRow`]s, those with
/// the most visitors first. Someone who came from two sites counts for both.
/// Reads each visit two or three times, and a play for each.
fn sites(db: &D1Database, week: Date) -> Result<D1PreparedStatement> {
    db.prepare(
        "SELECT referrer AS site, count(DISTINCT user_id) AS visitors, \
         count(DISTINCT iif(\
         EXISTS (SELECT 1 FROM plays WHERE user_id = visits.user_id AND date >= ?1), \
         user_id, NULL)) AS players \
         FROM visits WHERE date >= ?1 \
         GROUP BY referrer ORDER BY visitors DESC, site LIMIT ?2",
    )
    .bind(&[week.to_string().into(), SITES_LIMIT.into()])
}

/// How often visitors started the puzzles of one genre and tier.
#[derive(Deserialize, Serialize)]
struct StartsRow {
    genre: String,
    tier: String,
    starts: u32,
    /// How many of these puzzles the visitor has solved since.
    solved: u32,
}

/// The puzzles that visitors started since `week`, as [`StartsRow`]s. Reads
/// each start twice, and its play.
fn starts(db: &D1Database, week: Date) -> Result<D1PreparedStatement> {
    db.prepare(
        "SELECT genre, tier, count(*) AS starts, \
         sum(EXISTS (SELECT 1 FROM plays WHERE user_id = starts.user_id \
         AND date = starts.date AND genre = starts.genre AND tier = starts.tier)) AS solved \
         FROM starts WHERE created_at >= ?1 GROUP BY genre, tier ORDER BY genre, tier",
    )
    .bind(&[start_of(week)])
}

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

/// The plays since `week`, as [`TimesRow`]s. Reads them twice, as [`players`]
/// does.
fn times(db: &D1Database, week: Date) -> Result<D1PreparedStatement> {
    // D1 binds a number as a real one, so the division needs the cast.
    db.prepare(
        "SELECT genre, tier, CAST(time_ms / ?2 AS INTEGER) AS step, count(*) AS plays, \
         sum(help > 0) AS helped \
         FROM plays WHERE created_at >= ?1 \
         GROUP BY genre, tier, step ORDER BY genre, tier, step",
    )
    .bind(&[start_of(week), TIME_STEP_MS.into()])
}

/// What `times` say about each genre and tier.
fn puzzles(times: &[TimesRow]) -> Vec<Value> {
    times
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
        .collect()
}

/// When `date` starts, to compare with a `created_at`.
fn start_of(date: Date) -> JsValue {
    (date.starts_at() as f64).into()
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
