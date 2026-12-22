//! Players as others see them (docs/design.md, section 6.7):
//! `GET /api/players/{id}`.

use daily_core::Date;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use worker::{Env, Response, Result};

use crate::error;
use crate::plays::{self, PlayRow};
use crate::users::ATPROTO;

/// A player who shows others who they are, as public responses name them.
#[derive(Serialize)]
pub struct Player<'a> {
    /// The id others know them by.
    pub id: &'a str,
    /// The login that names them.
    pub provider: &'a str,
    pub subject: &'a str,
    pub handle: Option<&'a str>,
}

/// A row of `users` with the login that names its player.
#[derive(Deserialize)]
struct PlayerRow {
    user_id: String,
    provider: String,
    subject: String,
    handle: Option<String>,
}

/// `GET /api/players/{id}`: the streak and the latest plays of the player
/// that others know by `id`, while they show their name. The answer for a
/// player who hides it is the same as for an id that was never issued.
pub async fn player(env: &Env, id: &str, now_ms: i64) -> Result<Response> {
    let db = env.d1("DB")?;
    // Reads one row of each table, from the indexes users_public_id and
    // identities_user.
    let row: Option<PlayerRow> = db
        .prepare(
            "SELECT users.id AS user_id, provider, subject, handle FROM users \
             JOIN identities ON identities.user_id = users.id AND provider = ?2 \
             WHERE public_id = ?1 AND show_name = 1",
        )
        .bind(&[id.into(), ATPROTO.into()])?
        .first(None)
        .await?;
    let Some(row) = row else {
        return error(404, "not_found", "No player shows their records here");
    };
    let (plays, streak) = plays::records(&db, &row.user_id, None, Date::at(now_ms)).await?;
    let plays: Vec<Value> = plays.iter().map(PlayRow::to_public_json).collect();
    Response::from_json(&json!({
        "player": Player {
            id,
            provider: &row.provider,
            subject: &row.subject,
            handle: row.handle.as_deref(),
        },
        "streak": streak,
        "plays": plays,
    }))
}
