//! A play's replay (docs/design.md, section 6.3): `GET /api/plays/{id}/replay`.
//! daily-core decides who can watch it; this module reads the play and its log.

use daily_core::Date;
use daily_core::play::{ReplayAccess, ReplayRequest};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use serde_json::value::RawValue;
use worker::{Env, Response, Result};

use crate::players::Player;
use crate::plays::{PLAY_COLUMNS, PlayRow};
use crate::session::Visitor;
use crate::users::ATPROTO;
use crate::{error, private_json, rows};

/// What a replay needs besides its play: the log, what decides who can watch
/// it, and the login that names its player. That login's columns are NULL for a
/// player who doesn't show their name.
#[derive(Deserialize)]
struct ReplayRow {
    log: String,
    mine: u8,
    solved: u8,
    show_replays: Option<u8>,
    public_id: Option<String>,
    provider: Option<String>,
    subject: Option<String>,
    handle: Option<String>,
}

/// The answer.
#[derive(Serialize)]
struct Replay<'a> {
    play: Value,
    /// Who played, as others see them, or `None` for Anonymous.
    player: Option<Player<'a>>,
    /// Whether the play is the visitor's own.
    mine: bool,
    /// Whether the visitor has solved the puzzle.
    solved: bool,
    /// The log, as the browser that played sent it (6.2).
    log: Box<RawValue>,
}

/// `GET /api/plays/{id}/replay`: a play and its moves, for its player, and for
/// others if the player shows their replays and the visitor has solved the
/// puzzle or its date has ended. A replay that its player keeps to themselves
/// looks like one that doesn't exist.
pub async fn replay(env: &Env, visitor: &Visitor, id: &str, now_ms: i64) -> Result<Response> {
    let db = env.d1("DB")?;
    // Reads one row of each table by its key, and the visitor's own play from
    // the index on (user_id, date, genre, tier). The last join matches only for
    // a player who shows their name.
    let results = db
        .batch(vec![
            db.prepare(format!("SELECT {PLAY_COLUMNS} FROM plays WHERE id = ?1"))
                .bind(&[id.into()])?,
            db.prepare(
                "SELECT log, plays.user_id = ?2 AS mine, \
                 EXISTS (SELECT 1 FROM plays AS own WHERE own.user_id = ?2 \
                 AND own.date = plays.date AND own.genre = plays.genre \
                 AND own.tier = plays.tier) AS solved, \
                 show_replays, public_id, provider, subject, handle \
                 FROM plays \
                 JOIN play_logs ON play_logs.play_id = plays.id \
                 JOIN users ON users.id = plays.user_id \
                 LEFT JOIN identities ON identities.user_id = users.id \
                 AND provider = ?3 AND show_name = 1 \
                 WHERE plays.id = ?1",
            )
            .bind(&[id.into(), visitor.uid().into(), ATPROTO.into()])?,
        ])
        .await?;
    let play: Option<PlayRow> = rows(&results, 0)?.pop();
    let row: Option<ReplayRow> = rows(&results, 1)?.pop();
    let (Some(play), Some(row)) = (play, row) else {
        return not_found();
    };

    let request = ReplayRequest {
        date: play.date()?,
        mine: row.mine == 1,
        shown: row.show_replays == Some(1),
        solved: row.solved == 1,
    };
    match request.access(Date::at(now_ms)) {
        ReplayAccess::Open => {}
        ReplayAccess::Unsolved => {
            return error(403, "not_solved", "Solve the puzzle first");
        }
        ReplayAccess::Hidden => return not_found(),
    }
    private_json(
        &Replay {
            play: play.to_public_json(),
            player: Player::shown(
                row.public_id.as_deref(),
                row.provider.as_deref(),
                row.subject.as_deref(),
                row.handle.as_deref(),
            ),
            mine: request.mine,
            solved: request.solved,
            log: RawValue::from_string(row.log)?,
        },
        200,
    )
}

/// The answer for a play that doesn't exist, and for one whose replay the
/// visitor can't know about.
fn not_found() -> Result<Response> {
    error(404, "not_found", "No such replay")
}
