//! The leaderboards (docs/design.md, section 6.3) of a daily puzzle,
//! `GET /api/leaderboard/{genre}/{date}/{tier}`, and of one of free play,
//! `GET /api/puzzles/{id}/leaderboard`.
//!
//! The response is the same for everyone. It says who played only for the
//! players who chose to show their name (6.7). A page finds the visitor's own
//! play by its id.

use daily_core::{Date, play};
use serde::Deserialize;
use serde_json::json;
use worker::{Env, Response, Result};

use crate::error;
use crate::players::Player;
use crate::users::ATPROTO;

/// How many plays a leaderboard lists.
const LIST_LIMIT: usize = 100;

/// A row of `plays` or `free_plays`, as a leaderboard lists it, with what its
/// player shows others. The columns of the login that names them are NULL for a
/// player who doesn't show their name.
#[derive(Deserialize)]
struct EntryRow {
    id: String,
    time_ms: u32,
    hints_used: u32,
    checks_used: u32,
    official: u8,
    help: u8,
    show_replays: Option<u8>,
    public_id: Option<String>,
    provider: Option<String>,
    subject: Option<String>,
    handle: Option<String>,
}

impl EntryRow {
    /// Whether the play has a rank: solved on the puzzle's date, without
    /// help.
    fn is_ranked(&self) -> bool {
        self.official == 1 && self.help == 0
    }

    /// Who played, as others see them, or `None` for Anonymous.
    fn player(&self) -> Option<Player<'_>> {
        Player::shown(
            self.public_id.as_deref(),
            self.provider.as_deref(),
            self.subject.as_deref(),
            self.handle.as_deref(),
        )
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
    // The row past the list only tells that there are more. The last join
    // matches only for a player who shows their name.
    let rows = env
        .d1("DB")?
        .prepare(format!(
            "SELECT plays.id, time_ms, hints_used, checks_used, official, help, \
             show_replays, public_id, provider, subject, handle \
             FROM plays \
             LEFT JOIN users ON users.id = plays.user_id \
             LEFT JOIN identities ON identities.user_id = users.id \
             AND provider = ?4 AND show_name = 1 \
             WHERE date = ?1 AND genre = ?2 AND tier = ?3 \
             ORDER BY official DESC, help, time_ms LIMIT {}",
            LIST_LIMIT + 1
        ))
        .bind(&[
            date.to_string().into(),
            genre.into(),
            tier.into(),
            ATPROTO.into(),
        ])?
        .all()
        .await?
        .results()?;
    list(rows)
}

/// Everyone who solved a puzzle of free play, as for a daily one. It has no
/// date, so each play without help is ranked. There are no replays to watch.
pub async fn free(env: &Env, puzzle: &str) -> Result<Response> {
    // As above, with the index free_plays_ranking.
    let rows = env
        .d1("DB")?
        .prepare(format!(
            "SELECT free_plays.id, time_ms, hints_used, checks_used, 1 AS official, help, \
             NULL AS show_replays, public_id, provider, subject, handle \
             FROM free_plays \
             LEFT JOIN users ON users.id = free_plays.user_id \
             LEFT JOIN identities ON identities.user_id = users.id \
             AND provider = ?2 AND show_name = 1 \
             WHERE puzzle_id = ?1 \
             ORDER BY help, time_ms LIMIT {}",
            LIST_LIMIT + 1
        ))
        .bind(&[puzzle.into(), ATPROTO.into()])?
        .all()
        .await?
        .results()?;
    list(rows)
}

/// The response with these plays, in their order. They are one more than
/// `LIST_LIMIT` if there are more.
fn list(mut rows: Vec<EntryRow>) -> Result<Response> {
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
                "player": row.player(),
                // Whether others can watch its replay.
                "replay": row.show_replays == Some(1),
            })
        })
        .collect();
    Response::from_json(&json!({ "entries": entries, "more": more }))
}
