//! Who opens the site and who starts a puzzle, for its owner (docs/design.md,
//! section 6.8): `POST /api/visits` and `POST /api/starts`. The pages send
//! both on their own and don't wait for the answer.

use daily_core::Date;
use daily_core::stats::site;
use serde::Deserialize;
use worker::{Env, Request, Response, Result};

use crate::session::Visitor;
use crate::{error, nullable, small_json};

/// What `POST /api/visits` takes.
#[derive(Deserialize)]
struct Visit {
    /// The host of the other site whose link the visitor followed, or null.
    referrer: Option<String>,
}

/// What `POST /api/starts` takes: the puzzle that the visitor started.
#[derive(Deserialize)]
struct Start {
    date: String,
    genre: String,
    tier: String,
}

/// `POST /api/visits`: the visitor opened the site. Only their first visit of
/// the day is stored, and it creates no `users` row (4.1).
pub async fn visit(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    now_ms: i64,
) -> Result<Response> {
    let Some(Visit { referrer }) = small_json(req).await? else {
        return error(400, "bad_request", "Malformed visit");
    };
    env.d1("DB")?
        .prepare(
            "INSERT INTO visits (user_id, date, referrer) VALUES (?1, ?2, ?3) \
             ON CONFLICT (user_id, date) DO NOTHING",
        )
        .bind(&[
            visitor.uid().into(),
            Date::at(now_ms).to_string().into(),
            nullable(referrer.as_deref().and_then(site)),
        ])?
        .run()
        .await?;
    Ok(Response::empty()?.with_status(204))
}

/// `POST /api/starts`: the visitor pressed Start on a daily puzzle. Only their
/// first time with a puzzle is stored, and only if they haven't solved it. A
/// puzzle that doesn't exist or isn't out yet leaves nothing.
pub async fn start(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    now_ms: i64,
) -> Result<Response> {
    let Some(Start { date, genre, tier }) = small_json(req).await? else {
        return error(400, "bad_request", "Malformed start");
    };
    // Reads the puzzle from its primary key, and the play from the `UNIQUE`
    // index.
    env.d1("DB")?
        .prepare(
            "INSERT INTO starts (user_id, date, genre, tier, created_at) \
             SELECT ?1, date, genre, tier, ?5 FROM daily_puzzles AS puzzle \
             WHERE date = ?2 AND genre = ?3 AND tier = ?4 AND date <= ?6 \
             AND NOT EXISTS (SELECT 1 FROM plays WHERE user_id = ?1 \
             AND date = puzzle.date AND genre = puzzle.genre AND tier = puzzle.tier) \
             ON CONFLICT (user_id, date, genre, tier) DO NOTHING",
        )
        .bind(&[
            visitor.uid().into(),
            date.into(),
            genre.into(),
            tier.into(),
            (now_ms as f64).into(),
            Date::at(now_ms).to_string().into(),
        ])?
        .run()
        .await?;
    Ok(Response::empty()?.with_status(204))
}
