//! The archive of past days (docs/design.md, sections 3.3 and 5.4):
//! `GET /api/days`.

use daily_core::{Date, archive};
use serde::{Deserialize, Serialize};
use serde_json::json;
use worker::{Env, Request, Response, Result};

use crate::{date_param, error, rows};

/// A row of `daily_puzzles`, with only what the archive shows of a puzzle:
/// not the puzzle itself.
#[derive(Deserialize, Serialize)]
struct PuzzleRow {
    #[serde(skip_serializing)]
    date: String,
    genre: String,
    tier: String,
    n: u32,
    difficulty: String,
}

/// The newest date with puzzles before a page, if there is one.
#[derive(Deserialize)]
struct OlderRow {
    older: Option<String>,
}

/// `GET /api/days?to={date}`: a page of the archive, which is the days with
/// puzzles among the 14 that end with `to`, or with today without it, newest
/// first. `older` is the `to` of the next page. No day after today is ever
/// listed, whatever `to` says.
pub async fn days(req: &Request, env: &Env, now_ms: i64) -> Result<Response> {
    let Ok(to) = date_param(&req.url()?, "to") else {
        return error(400, "bad_request", "`to` must be a date, YYYY-MM-DD");
    };
    let page = archive::page(to, Date::at(now_ms));
    let first = page.start().to_string();
    let last = page.end().to_string();

    let db = env.d1("DB")?;
    let results = db
        .batch(vec![
            // Reads one range of the primary key (date, genre, tier), in its
            // order.
            db.prepare(
                "SELECT date, genre, tier, n, difficulty FROM daily_puzzles \
                 WHERE date >= ?1 AND date <= ?2 ORDER BY date, genre, tier",
            )
            .bind(&[first.as_str().into(), last.into()])?,
            // Reads one row, the last one before that range.
            db.prepare("SELECT MAX(date) AS older FROM daily_puzzles WHERE date < ?1")
                .bind(&[first.as_str().into()])?,
        ])
        .await?;
    let puzzles: Vec<PuzzleRow> = rows(&results, 0)?;
    let older = rows(&results, 1)?.pop().and_then(|row: OlderRow| row.older);

    let days: Vec<_> = puzzles
        .chunk_by(|a, b| a.date == b.date)
        .rev()
        .map(|day| json!({ "date": day[0].date, "puzzles": day }))
        .collect();
    Response::from_json(&json!({ "days": days, "older": older }))
}
