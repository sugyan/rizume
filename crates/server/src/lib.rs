//! The Cloudflare Worker: the API under `/api/*` and, from Phase 1, Bluesky
//! login under `/oauth/*`. wrangler.toml serves web/dist as static assets and
//! runs the Worker first only for these two prefixes (docs/design.md,
//! section 3), so no other path reaches it.

use daily_core::Date;
use serde::Deserialize;
use serde_json::{Value, json};
use worker::{Context, Env, Request, Response, Result, console_error, event};

/// The endpoints, by path.
enum Route {
    /// `/api/health`
    Health,
    /// `/api/daily`, today's puzzles, or `/api/daily/{date}`.
    Daily(Option<Date>),
}

impl Route {
    fn of(path: &str) -> Option<Self> {
        match path {
            "/api/health" => Some(Self::Health),
            "/api/daily" => Some(Self::Daily(None)),
            _ => path
                .strip_prefix("/api/daily/")
                .and_then(Date::parse)
                .map(|date| Self::Daily(Some(date))),
        }
    }
}

#[event(fetch)]
async fn fetch(req: Request, env: Env, _ctx: Context) -> Result<Response> {
    let Some(route) = Route::of(&req.path()) else {
        return error(404, "not_found", "No such endpoint");
    };
    // worker 0.9's `Request::method` maps methods it doesn't know (PROPFIND,
    // PURGE, ...) to `Method::Get`, so match on the method string itself.
    // Every endpoint so far only reads. The runtime drops the body of a
    // response to HEAD.
    if !matches!(req.inner().method().as_str(), "GET" | "HEAD") {
        return method_not_allowed("GET, HEAD");
    }
    let response = match route {
        Route::Health => Response::from_json(&json!({ "status": "ok" })),
        Route::Daily(date) => daily(&env, date).await,
    };
    response.or_else(|e| {
        // D1 and JSON errors name what failed, never a puzzle.
        console_error!("{}: {e}", req.path());
        error(500, "internal", "Something went wrong")
    })
}

/// A row of `daily_puzzles`, without the columns the API doesn't serve. The
/// solution is one of them: the browser solves the puzzle itself, and the
/// stored solution stays on the server to check plays against.
#[derive(Deserialize)]
struct DailyPuzzleRow {
    genre: String,
    tier: String,
    n: u32,
    difficulty: String,
    puzzle: String,
}

/// `GET /api/daily` and `GET /api/daily/{date}` (docs/design.md, section
/// 5.4): a date's puzzles, every genre and tier, once the date has begun in
/// the site's day. `None` means today.
async fn daily(env: &Env, date: Option<Date>) -> Result<Response> {
    let today = Date::at(worker::Date::now().as_millis() as i64);
    let date = date.unwrap_or(today);
    if date > today {
        return error(404, "not_published", "This date's puzzles are not out yet");
    }

    // Reads the date's rows from the primary key (date, genre, tier).
    let rows: Vec<DailyPuzzleRow> = env
        .d1("DB")?
        .prepare(
            "SELECT genre, tier, n, difficulty, puzzle FROM daily_puzzles \
             WHERE date = ?1 ORDER BY genre, tier",
        )
        .bind(&[date.to_string().into()])?
        .all()
        .await?
        .results()?;
    let puzzles = rows
        .into_iter()
        .map(|row| {
            Ok(json!({
                "genre": row.genre,
                "tier": row.tier,
                "n": row.n,
                "difficulty": row.difficulty,
                "puzzle": serde_json::from_str::<Value>(&row.puzzle)?,
            }))
        })
        .collect::<Result<Vec<_>>>()?;

    Response::from_json(&json!({
        "date": date.to_string(),
        // When the date ends and the next one's puzzles come out, in epoch
        // milliseconds. Pages use it to tell whether a date is still today.
        "endsAt": date.ends_at(),
        "puzzles": puzzles,
    }))
}

/// An error response in the API's shape: `{ "error": { "code", "message" } }`.
fn error(status: u16, code: &str, message: &str) -> Result<Response> {
    Ok(
        Response::from_json(&json!({ "error": { "code": code, "message": message } }))?
            .with_status(status),
    )
}

/// A 405 for a known path, with the `Allow` header that HTTP requires.
fn method_not_allowed(allow: &str) -> Result<Response> {
    let mut res = error(405, "method_not_allowed", "Method not allowed")?;
    res.headers_mut().set("Allow", allow)?;
    Ok(res)
}
