//! Free play's puzzles (docs/design.md, section 3.4): `POST /api/puzzles`,
//! `GET /api/puzzles/next`, `GET /api/puzzles/{id}`,
//! `POST /api/puzzles/{id}/plays` and `GET /api/me/puzzles`. Their leaderboard
//! is in `leaderboard`. daily-core checks the plays; this module reads and
//! writes the `free_` tables.

use daily_core::Date;
use daily_core::free::{DIFFICULTIES, Kind, MAX_BODY_BYTES, NewPuzzle, Play, Stored};
use daily_core::play::Refusal;
use serde::Deserialize;
use serde_json::{Value, json};
use worker::{D1Database, D1PreparedStatement, Env, Request, Response, Result};

use crate::plays::refused;
use crate::session::{self, Visitor};
use crate::{error, json_up_to, nullable, private_json, rows};

/// How many puzzles `GET /api/puzzles/next` looks at, from a random one on and
/// again from the first one on, to find one that the visitor hasn't solved. It
/// bounds the rows that a player who has solved nearly all of them reads.
const CANDIDATES: u32 = 200;

/// How many puzzles `GET /api/me/puzzles` lists at a time.
const SOLVED_LIMIT: usize = 30;

/// The columns of `free_plays` that the API serves, in `PlayRow`'s order.
const PLAY_COLUMNS: &str = "id, time_ms, hints_used, checks_used, created_at";

/// A row of `free_plays`, as the API serves it to its player.
#[derive(Deserialize)]
struct PlayRow {
    id: String,
    time_ms: u32,
    hints_used: u32,
    checks_used: u32,
    created_at: i64,
}

impl PlayRow {
    fn to_json(&self) -> Value {
        json!({
            "id": self.id,
            "timeMs": self.time_ms,
            "hintsUsed": self.hints_used,
            "checksUsed": self.checks_used,
            "createdAt": self.created_at,
        })
    }
}

/// What a row of `free_puzzles` says about its puzzle.
#[derive(Deserialize)]
struct AboutRow {
    genre: String,
    n: u32,
    style: String,
    difficulty: Option<String>,
}

impl AboutRow {
    /// The puzzle `id` in the API's shape, without its board, and the visitor's
    /// play of it, or null.
    fn to_json(&self, id: &str, play: Option<&PlayRow>) -> Value {
        json!({
            "id": id,
            "genre": self.genre,
            "n": self.n,
            "style": Some(&self.style).filter(|style| !style.is_empty()),
            "difficulty": self.difficulty,
            "play": play.map(PlayRow::to_json),
        })
    }
}

/// A row of `free_puzzles`, without the solution, as in `daily_puzzles`: the
/// browser solves the puzzle itself.
#[derive(Deserialize)]
struct PuzzleRow {
    #[serde(flatten)]
    about: AboutRow,
    puzzle: String,
}

/// A row of `free_plays` with what its puzzle's row says about it.
#[derive(Deserialize)]
struct SolvedRow {
    puzzle_id: String,
    #[serde(flatten)]
    about: AboutRow,
    #[serde(flatten)]
    play: PlayRow,
}

/// The columns of `free_puzzles` that a play is checked against.
#[derive(Deserialize)]
struct SolutionRow {
    n: u32,
    solution: String,
}

/// The id of a puzzle of free play.
#[derive(Deserialize)]
struct IdRow {
    id: String,
}

/// `GET /api/puzzles/{id}`: a stored puzzle, and the visitor's play of it, or
/// null.
pub async fn puzzle(env: &Env, visitor: &Visitor, id: &str) -> Result<Response> {
    let db = env.d1("DB")?;
    // Reads a row of each table, from its primary key.
    let results = db
        .batch(vec![
            db.prepare(
                "SELECT genre, n, style, difficulty, puzzle FROM free_puzzles WHERE id = ?1",
            )
            .bind(&[id.into()])?,
            play_of(&db, visitor, id)?,
        ])
        .await?;
    let Some(row) = rows::<PuzzleRow>(&results, 0)?.pop() else {
        return refused(Refusal::NoSuchPuzzle);
    };
    let play = rows::<PlayRow>(&results, 1)?.pop();
    let mut answer = row.about.to_json(id, play.as_ref());
    answer["puzzle"] = serde_json::from_str(&row.puzzle)?;
    private_json(&answer, 200)
}

/// What `GET /api/me/puzzles` takes as its query string.
#[derive(Deserialize)]
struct Page {
    /// The `createdAt` of the last play on the page before this one.
    before: Option<i64>,
}

/// `GET /api/me/puzzles`: the puzzles of free play that the visitor solved, the
/// latest first, a page at a time. `more` says that there are others, which
/// they solved before these.
pub async fn solved(req: &Request, env: &Env, visitor: &Visitor) -> Result<Response> {
    let url = req.url()?;
    let Ok(page) = serde_html_form::from_str::<Page>(url.query().unwrap_or_default()) else {
        return error(400, "bad_request", "`before` must be a time in epoch ms");
    };
    if visitor.is_new() {
        return private_json(&json!({ "puzzles": [], "more": false }), 200);
    }
    // Without one, a time far ahead.
    let before = page.before.unwrap_or(1 << 53);
    // Reads the index free_plays_latest backwards, and a row of each table for
    // every play on the page. One more than the page holds tells if it is the
    // last.
    let mut solved: Vec<SolvedRow> = env
        .d1("DB")?
        .prepare(format!(
            "SELECT puzzle_id, genre, n, style, difficulty, free_plays.id AS id, time_ms, \
             hints_used, checks_used, free_plays.created_at AS created_at \
             FROM free_plays JOIN free_puzzles ON free_puzzles.id = puzzle_id \
             WHERE user_id = ?1 AND free_plays.created_at < ?2 \
             ORDER BY free_plays.created_at DESC LIMIT {}",
            SOLVED_LIMIT + 1
        ))
        .bind(&[visitor.uid().into(), (before as f64).into()])?
        .all()
        .await?
        .results()?;
    let more = solved.len() > SOLVED_LIMIT;
    solved.truncate(SOLVED_LIMIT);
    let puzzles: Vec<_> = solved
        .iter()
        .map(|row| row.about.to_json(&row.puzzle_id, Some(&row.play)))
        .collect();
    private_json(&json!({ "puzzles": puzzles, "more": more }), 200)
}

/// What `GET /api/puzzles/next` takes as its query string.
#[derive(Deserialize)]
struct Wanted {
    genre: String,
    n: u32,
    style: Option<String>,
    difficulty: Option<String>,
    /// The id of the puzzle that the player is leaving, if it is a stored one.
    not: Option<String>,
}

/// `GET /api/puzzles/next`: the id of a stored puzzle of the kind that the
/// visitor asks for, which they haven't solved, or null if there is none. Only
/// puzzles that daily-gen has checked come up.
pub async fn next(req: &Request, env: &Env, visitor: &Visitor) -> Result<Response> {
    let url = req.url()?;
    let Ok(wanted) = serde_html_form::from_str::<Wanted>(url.query().unwrap_or_default()) else {
        return error(400, "bad_request", "Malformed query");
    };
    let kind = Kind {
        genre: wanted.genre,
        n: wanted.n,
        style: wanted.style,
        difficulty: wanted.difficulty,
    };
    if !kind.is_known() {
        return error(400, "bad_request", "No such kind of puzzle");
    }

    // Ids are spread evenly, so a random one is a place to start from. For any
    // difficulty, the last digits of it say which one comes first.
    let from = session::new_id()?;
    let difficulties = match &kind.difficulty {
        Some(difficulty) => vec![difficulty.as_str()],
        None => {
            let first = usize::from_str_radix(&from[28..], 16).unwrap_or(0) % DIFFICULTIES.len();
            [&DIFFICULTIES[first..], &DIFFICULTIES[..first]].concat()
        }
    };
    let db = env.d1("DB")?;
    let mut statements = Vec::new();
    for difficulty in difficulties {
        for range in ["id >= ?5", "id < ?5"] {
            // Reads the index free_puzzles_offered in its own order, and the
            // visitor's play of each puzzle from the primary key, until one is
            // missing.
            statements.push(
                db.prepare(format!(
                    "SELECT id FROM (SELECT id FROM free_puzzles \
                     WHERE genre = ?1 AND n = ?2 AND style = ?3 AND difficulty = ?4 \
                     AND checked_rev IS NOT NULL AND {range} \
                     ORDER BY id LIMIT {CANDIDATES}) AS candidate \
                     WHERE id <> ?6 AND NOT EXISTS (SELECT 1 FROM free_plays \
                     WHERE user_id = ?7 AND puzzle_id = candidate.id) LIMIT 1"
                ))
                .bind(&[
                    kind.genre.as_str().into(),
                    f64::from(kind.n).into(),
                    kind.style.as_deref().unwrap_or_default().into(),
                    difficulty.into(),
                    from.as_str().into(),
                    wanted.not.as_deref().unwrap_or_default().into(),
                    visitor.uid().into(),
                ])?,
            );
        }
    }
    let results = db.batch(statements).await?;
    let mut found = None;
    for i in 0..results.len() {
        found = rows::<IdRow>(&results, i)?.pop();
        if found.is_some() {
            break;
        }
    }
    private_json(&json!({ "id": found.map(|row| row.id) }), 200)
}

/// `POST /api/puzzles`: stores the visitor's play of a puzzle that their
/// browser made, and the puzzle with it, if nobody has solved it before.
pub async fn add_puzzle(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    now_ms: i64,
) -> Result<Response> {
    let Some(new) = json_up_to::<NewPuzzle>(req, MAX_BODY_BYTES).await? else {
        return error(400, "bad_request", "Malformed puzzle");
    };
    if !new.kind.is_known() {
        return error(400, "bad_request", "No such kind of puzzle");
    }
    store(env, visitor, &new.id(), &new.play, Some(&new), now_ms).await
}

/// `POST /api/puzzles/{id}/plays`: stores the visitor's play of a stored puzzle.
pub async fn add_play(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    id: &str,
    now_ms: i64,
) -> Result<Response> {
    let Some(play) = json_up_to::<Play>(req, MAX_BODY_BYTES).await? else {
        return error(400, "bad_request", "Malformed play");
    };
    store(env, visitor, id, &play, None, now_ms).await
}

/// Stores the visitor's play of the puzzle `id`, unless they already have one,
/// since the first completion stands. A puzzle that isn't stored yet is `new`.
/// Answers 201 with the new play, or 200 with the earlier one. As with a daily
/// puzzle, a visitor's first play creates their `users` row.
async fn store(
    env: &Env,
    visitor: &Visitor,
    id: &str,
    play: &Play,
    new: Option<&NewPuzzle>,
    now_ms: i64,
) -> Result<Response> {
    let db = env.d1("DB")?;
    let user = visitor.uid();
    let today = Date::at(now_ms).to_string();
    // Reads a few rows, all from primary keys.
    let results = db
        .batch(vec![
            db.prepare("SELECT n, solution FROM free_puzzles WHERE id = ?1")
                .bind(&[id.into()])?,
            play_of(&db, visitor, id)?,
            db.prepare(
                "SELECT \
                 coalesce((SELECT puzzles FROM free_days WHERE date = ?1), 0) AS puzzles, \
                 coalesce((SELECT plays FROM free_days WHERE date = ?1), 0) AS plays, \
                 coalesce((SELECT sum(solved_on_last) FROM free_totals \
                 WHERE user_id = ?2 AND last_date = ?1), 0) AS own",
            )
            .bind(&[today.as_str().into(), user.into()])?,
        ])
        .await?;
    if let Some(earlier) = rows::<PlayRow>(&results, 1)?.pop() {
        return stored(id, &earlier, 200);
    }
    let known: Option<SolutionRow> = rows(&results, 0)?.pop();
    let checked = match (&known, new) {
        (Some(known), _) => play.check(known.n, &serde_json::from_str(&known.solution)?),
        (None, Some(new)) => play.check(new.kind.n, &new.play.final_board),
        (None, None) => Err(Refusal::NoSuchPuzzle),
    };
    if let Err(refusal) = checked {
        return refused(refusal);
    }
    let so_far: Stored = rows(&results, 2)?.pop().unwrap_or_default();
    if !so_far.has_room(known.is_none()) {
        return refused(Refusal::LimitReached);
    }

    let play_id = session::new_id()?;
    let mut statements = vec![
        db.prepare(
            "INSERT INTO users (id, created_at, updated_at) VALUES (?1, ?2, ?2) \
             ON CONFLICT (id) DO NOTHING",
        )
        .bind(&[user.into(), (now_ms as f64).into()])?,
    ];
    if let (None, Some(new)) = (&known, new) {
        statements.push(
            db.prepare(
                "INSERT INTO free_puzzles \
                 (id, genre, n, style, difficulty, puzzle, solution, created_at) \
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) ON CONFLICT (id) DO NOTHING",
            )
            .bind(&[
                id.into(),
                new.kind.genre.as_str().into(),
                f64::from(new.kind.n).into(),
                new.kind.style.as_deref().unwrap_or_default().into(),
                nullable(new.kind.difficulty.as_deref()),
                new.puzzle.to_string().into(),
                new.play.final_board.to_string().into(),
                (now_ms as f64).into(),
            ])?,
        );
    }
    statements.extend([
        db.prepare(
            "INSERT INTO free_plays \
             (user_id, puzzle_id, id, time_ms, hints_used, checks_used, created_at) \
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (user_id, puzzle_id) DO NOTHING",
        )
        .bind(&[
            user.into(),
            id.into(),
            play_id.as_str().into(),
            f64::from(play.time_ms).into(),
            f64::from(play.hints_used).into(),
            f64::from(play.checks_used).into(),
            (now_ms as f64).into(),
        ])?,
        // The play's id is new, so the two counts below go up only if the insert
        // above stored it.
        db.prepare(
            "INSERT INTO free_totals (user_id, genre, solved, last_date, solved_on_last) \
             SELECT user_id, genre, 1, ?4, 1 FROM free_plays \
             JOIN free_puzzles ON free_puzzles.id = puzzle_id \
             WHERE user_id = ?1 AND puzzle_id = ?2 AND free_plays.id = ?3 \
             ON CONFLICT (user_id, genre) DO UPDATE SET solved = solved + 1, \
             solved_on_last = iif(last_date = excluded.last_date, solved_on_last, 0) + 1, \
             last_date = excluded.last_date",
        )
        .bind(&[
            user.into(),
            id.into(),
            play_id.as_str().into(),
            today.as_str().into(),
        ])?,
        db.prepare(
            "INSERT INTO free_days (date, puzzles, plays) \
             SELECT ?4, ?5, 1 FROM free_plays \
             WHERE user_id = ?1 AND puzzle_id = ?2 AND id = ?3 \
             ON CONFLICT (date) DO UPDATE SET \
             puzzles = puzzles + excluded.puzzles, plays = plays + 1",
        )
        .bind(&[
            user.into(),
            id.into(),
            play_id.as_str().into(),
            today.as_str().into(),
            f64::from(u8::from(known.is_none())).into(),
        ])?,
        play_of(&db, visitor, id)?,
    ]);
    let results = db.batch(statements).await?;
    let play: PlayRow = rows(&results, results.len() - 1)?
        .pop()
        .ok_or_else(|| worker::Error::RustError("the play was not stored".into()))?;
    stored(id, &play, if play.id == play_id { 201 } else { 200 })
}

/// The answer to a submitted play: the puzzle's id, which its link has, and the
/// play that stands.
fn stored(id: &str, play: &PlayRow, status: u16) -> Result<Response> {
    private_json(&json!({ "id": id, "play": play.to_json() }), status)
}

/// The visitor's play of a puzzle, if they have one.
fn play_of(db: &D1Database, visitor: &Visitor, puzzle: &str) -> Result<D1PreparedStatement> {
    db.prepare(format!(
        "SELECT {PLAY_COLUMNS} FROM free_plays WHERE user_id = ?1 AND puzzle_id = ?2"
    ))
    .bind(&[visitor.uid().into(), puzzle.into()])
}
