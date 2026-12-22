//! A daily puzzle's leaderboard (docs/design.md, section 6.3):
//! `GET /api/leaderboard/{genre}/{date}/{tier}`.
//!
//! The response is the same for everyone, and says nothing about who a
//! player is. A page finds the visitor's own play by its id.

use daily_core::{Date, play};
use serde::Deserialize;
use serde_json::json;
use worker::{Env, Response, Result};

use crate::error;

/// How many plays a leaderboard lists.
const LIST_LIMIT: usize = 100;

/// A row of `plays`, as a leaderboard lists it.
#[derive(Deserialize)]
struct EntryRow {
    id: String,
    time_ms: u32,
    hints_used: u32,
    checks_used: u32,
    official: u8,
    help: u8,
}

impl EntryRow {
    /// Whether the play has a rank: solved on the puzzle's date, without
    /// help.
    fn is_ranked(&self) -> bool {
        self.official == 1 && self.help == 0
    }
}

/// Everyone who solved a puzzle, up to `LIST_LIMIT`: the ranked plays first,
/// fastest first, then the plays with help and those from after the puzzle's
/// date. A puzzle that doesn't exist has nobody, like one that nobody has
/// solved yet.
pub async fn leaderboard(
    env: &Env,
    genre: &str,
    date: Date,
    tier: &str,
    now_ms: i64,
) -> Result<Response> {
    if date > Date::at(now_ms) {
        return error(404, "not_published", "This date's puzzles are not out yet");
    }
    // Reads the index plays_ranking in its own order, and stops at the limit.
    // The row past the list only tells that there are more.
    let mut rows: Vec<EntryRow> = env
        .d1("DB")?
        .prepare(format!(
            "SELECT id, time_ms, hints_used, checks_used, official, help FROM plays \
             WHERE date = ?1 AND genre = ?2 AND tier = ?3 \
             ORDER BY official DESC, help, time_ms LIMIT {}",
            LIST_LIMIT + 1
        ))
        .bind(&[date.to_string().into(), genre.into(), tier.into()])?
        .all()
        .await?
        .results()?;
    let more = rows.len() > LIST_LIMIT;
    rows.truncate(LIST_LIMIT);

    let times: Vec<u32> = rows
        .iter()
        .take_while(|row| row.is_ranked())
        .map(|row| row.time_ms)
        .collect();
    let ranks = play::ranks(&times);
    let entries: Vec<_> = rows
        .iter()
        .enumerate()
        .map(|(i, row)| {
            json!({
                "id": row.id,
                "rank": ranks.get(i),
                "timeMs": row.time_ms,
                "hintsUsed": row.hints_used,
                "checksUsed": row.checks_used,
                "official": row.official == 1,
            })
        })
        .collect();
    Response::from_json(&json!({ "entries": entries, "more": more }))
}
