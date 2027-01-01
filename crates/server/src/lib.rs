//! The Cloudflare Worker: the API under `/api/*` and Bluesky login under
//! `/oauth/*`. wrangler.toml serves web/dist as static assets and runs the
//! Worker first only for these two prefixes (docs/design.md, section 3), so
//! no other path reaches it.

mod admin;
mod days;
mod free;
mod http;
mod leaderboard;
mod oauth;
mod players;
mod plays;
mod replay;
mod session;
mod state_store;
mod users;
mod visits;

use std::future::Future;
use std::pin::Pin;

use daily_core::Date;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use session::{Keys, Visitor};
use worker::wasm_bindgen::JsValue;
use worker::{Context, D1Result, Env, Request, Response, Result, Url, console_error, event};

/// The endpoints, by path (docs/design.md, section 8).
enum Route {
    /// `/api/health`
    Health,
    /// `/api/daily`, today's puzzles, or `/api/daily/{date}`.
    Daily(Option<Date>),
    /// `/api/days`
    Days,
    /// `/api/leaderboard/{genre}/{date}/{tier}`
    Leaderboard {
        genre: String,
        date: Date,
        tier: String,
    },
    /// `/api/players/{id}`
    Player(String),
    /// `/api/me`
    Me,
    /// `/api/plays`
    Plays,
    /// `/api/plays/{id}/replay`
    Replay(String),
    /// `/api/puzzles`
    NewPuzzle,
    /// `/api/puzzles/next`
    NextPuzzle,
    /// `/api/puzzles/{id}`
    Puzzle(String),
    /// `/api/puzzles/{id}/plays`
    PuzzlePlays(String),
    /// `/api/puzzles/{id}/leaderboard`
    PuzzleLeaderboard(String),
    /// `/api/me/plays`
    MyPlays,
    /// `/api/me/puzzles`
    MyPuzzles,
    /// `/api/me/records`
    MyRecords,
    /// `/api/me/daily/{date}`
    MyDay(Date),
    /// `/api/me/settings`
    Settings,
    /// `/api/visits`
    Visits,
    /// `/api/starts`
    Starts,
    /// `/api/admin/stats`
    Stats,
    /// `/oauth/client-metadata.json`
    ClientMetadata,
    /// `/oauth/jwks.json`
    Jwks,
    /// `/oauth/login`
    Login,
    /// `/oauth/callback`
    Callback,
    /// `/oauth/logout`
    Logout,
}

impl Route {
    fn of(path: &str) -> Option<Self> {
        match path {
            "/api/health" => Some(Self::Health),
            "/api/daily" => Some(Self::Daily(None)),
            "/api/days" => Some(Self::Days),
            "/api/me" => Some(Self::Me),
            "/api/plays" => Some(Self::Plays),
            "/api/puzzles" => Some(Self::NewPuzzle),
            "/api/puzzles/next" => Some(Self::NextPuzzle),
            "/api/me/plays" => Some(Self::MyPlays),
            "/api/me/puzzles" => Some(Self::MyPuzzles),
            "/api/me/records" => Some(Self::MyRecords),
            "/api/me/settings" => Some(Self::Settings),
            "/api/visits" => Some(Self::Visits),
            "/api/starts" => Some(Self::Starts),
            "/api/admin/stats" => Some(Self::Stats),
            "/oauth/client-metadata.json" => Some(Self::ClientMetadata),
            "/oauth/jwks.json" => Some(Self::Jwks),
            "/oauth/login" => Some(Self::Login),
            "/oauth/callback" => Some(Self::Callback),
            "/oauth/logout" => Some(Self::Logout),
            _ => {
                if let Some(date) = path.strip_prefix("/api/daily/") {
                    Date::parse(date).map(|date| Self::Daily(Some(date)))
                } else if let Some(date) = path.strip_prefix("/api/me/daily/") {
                    Date::parse(date).map(Self::MyDay)
                } else if let Some(id) = path.strip_prefix("/api/players/") {
                    Some(Self::Player(id.into()))
                } else if let Some(play) = path.strip_prefix("/api/plays/") {
                    play.strip_suffix("/replay")
                        .map(|id| Self::Replay(id.into()))
                } else if let Some(puzzle) = path.strip_prefix("/api/puzzles/") {
                    match puzzle.split_once('/') {
                        None => Some(Self::Puzzle(puzzle.into())),
                        Some((id, "plays")) => Some(Self::PuzzlePlays(id.into())),
                        Some((id, "leaderboard")) => Some(Self::PuzzleLeaderboard(id.into())),
                        Some(_) => None,
                    }
                } else if let Some(puzzle) = path.strip_prefix("/api/leaderboard/") {
                    let mut parts = puzzle.split('/');
                    match (parts.next(), parts.next(), parts.next(), parts.next()) {
                        (Some(genre), Some(date), Some(tier), None) => Some(Self::Leaderboard {
                            genre: genre.into(),
                            date: Date::parse(date)?,
                            tier: tier.into(),
                        }),
                        _ => None,
                    }
                } else {
                    None
                }
            }
        }
    }

    /// The methods the endpoint answers. The runtime drops the body of a
    /// response to HEAD.
    fn methods(&self) -> &'static [&'static str] {
        match self {
            Self::Logout
            | Self::Plays
            | Self::NewPuzzle
            | Self::PuzzlePlays(_)
            | Self::Settings
            | Self::Visits
            | Self::Starts => &["POST"],
            _ => &["GET", "HEAD"],
        }
    }

    /// Whether the endpoint knows who the visitor is, from the session
    /// cookie. The others neither read nor set it, so their responses can
    /// be cached (docs/design.md, section 4.1).
    fn has_visitor(&self) -> bool {
        matches!(
            self,
            Self::Me
                | Self::Login
                | Self::Callback
                | Self::Logout
                | Self::Plays
                | Self::Replay(_)
                | Self::NewPuzzle
                | Self::NextPuzzle
                | Self::Puzzle(_)
                | Self::PuzzlePlays(_)
                | Self::MyPlays
                | Self::MyPuzzles
                | Self::MyRecords
                | Self::MyDay(_)
                | Self::Settings
                | Self::Visits
                | Self::Starts
                | Self::Stats
        )
    }
}

#[event(fetch)]
async fn fetch(mut req: Request, env: Env, _ctx: Context) -> Result<Response> {
    let Some(route) = Route::of(&req.path()) else {
        return error(404, "not_found", "No such endpoint");
    };
    // worker 0.9's `Request::method` maps methods it doesn't know (PROPFIND,
    // PURGE, ...) to `Method::Get`, so match on the method string itself.
    let method = req.inner().method();
    if !route.methods().contains(&method.as_str()) {
        return method_not_allowed(&route.methods().join(", "));
    }
    // A state-changing request must come from the site's own pages.
    if method == "POST" && !same_origin(&req)? {
        return error(403, "forbidden", "Cross-origin request");
    }
    let response = if route.has_visitor() {
        with_visitor(&mut req, &env, route).await
    } else {
        let now_ms = worker::Date::now().as_millis() as i64;
        match route {
            Route::Health => Response::from_json(&json!({ "status": "ok" })),
            Route::Daily(date) => boxed(daily(&env, date)).await,
            Route::Days => boxed(days::days(&req, &env, now_ms)).await,
            Route::Leaderboard { genre, date, tier } => {
                boxed(leaderboard::leaderboard(&env, &genre, date, &tier, now_ms)).await
            }
            Route::PuzzleLeaderboard(id) => boxed(leaderboard::free(&env, &id)).await,
            Route::Player(id) => boxed(players::player(&env, &id, now_ms)).await,
            Route::ClientMetadata => oauth::client_metadata(&env, now_ms),
            Route::Jwks => oauth::jwks(&env, now_ms),
            _ => unreachable!("routes with a visitor are handled above"),
        }
    };
    response.or_else(|e| {
        // Errors name what failed, never a puzzle, a token or a key.
        console_error!("{}: {e}", req.path());
        error(500, "internal", "Something went wrong")
    })
}

/// Answers a request to an endpoint that knows the visitor, and sets the
/// session cookie when it has to change.
async fn with_visitor(req: &mut Request, env: &Env, route: Route) -> Result<Response> {
    let now_ms = worker::Date::now().as_millis() as i64;
    let keys = Keys::from_env(env)?;
    let mut visitor = Visitor::of(req, &keys, now_ms)?;
    let mut response = match route {
        Route::Me => boxed(me(env, &visitor)).await?,
        Route::Login => boxed(oauth::login(req, env, &visitor, now_ms)).await?,
        Route::Callback => boxed(oauth::callback(req, env, &mut visitor, now_ms)).await?,
        Route::Logout => oauth::logout(&mut visitor, now_ms)?,
        Route::Plays => boxed(plays::submit(req, env, &visitor, now_ms)).await?,
        Route::Replay(id) => boxed(replay::replay(env, &visitor, &id, now_ms)).await?,
        Route::NewPuzzle => boxed(free::add_puzzle(req, env, &visitor, now_ms)).await?,
        Route::NextPuzzle => boxed(free::next(req, env, &visitor)).await?,
        Route::Puzzle(id) => boxed(free::puzzle(env, &visitor, &id)).await?,
        Route::PuzzlePlays(id) => boxed(free::add_play(req, env, &visitor, &id, now_ms)).await?,
        Route::MyPlays => boxed(plays::history(req, env, &visitor, now_ms)).await?,
        Route::MyPuzzles => boxed(free::solved(req, env, &visitor)).await?,
        Route::MyRecords => boxed(plays::my_records(env, &visitor, now_ms)).await?,
        Route::MyDay(date) => boxed(plays::day(env, &visitor, date, now_ms)).await?,
        Route::Settings => boxed(settings(req, env, &visitor, now_ms)).await?,
        Route::Visits => boxed(visits::visit(req, env, &visitor, now_ms)).await?,
        Route::Starts => boxed(visits::start(req, env, &visitor, now_ms)).await?,
        Route::Stats => boxed(admin::stats(env, &visitor, now_ms)).await?,
        _ => unreachable!("only routes with a visitor come here"),
    };
    visitor.set_cookie(&mut response, &keys)?;
    Ok(response)
}

/// Puts an endpoint's future behind a pointer, so that its code becomes
/// functions of its own instead of being inlined into `fetch`. V8 compiles each
/// WebAssembly function the first time it runs, so the first request on a new
/// isolate then compiles only the endpoint it calls (docs/design.md, 4.3).
fn boxed<'a>(
    future: impl Future<Output = Result<Response>> + 'a,
) -> Pin<Box<dyn Future<Output = Result<Response>> + 'a>> {
    Box::pin(future)
}

/// Whether a request's `Origin` is the origin it was sent to. Browsers send
/// `Origin` with every POST, so a missing one fails too.
fn same_origin(req: &Request) -> Result<bool> {
    let url = req.url()?;
    let origin = url.origin().ascii_serialization();
    Ok(req.headers().get("Origin")?.as_deref() == Some(origin.as_str()))
}

/// `GET /api/me`: who the visitor is, the identities they have logged in
/// with, and what they chose to show others. A visitor who never logged in has
/// no identities and nothing to show.
async fn me(env: &Env, visitor: &Visitor) -> Result<Response> {
    let (identities, shown) = if visitor.is_new() {
        Default::default()
    } else {
        users::account(&env.d1("DB")?, visitor.uid()).await?
    };
    private_json(
        &json!({
            "uid": visitor.uid(),
            "identities": identities,
            "showName": shown.name(),
            "publicId": shown.public_id,
            "showReplays": shown.replays(),
        }),
        200,
    )
}

/// A setting kept with the account, as `POST /api/me/settings` takes it: an
/// object with one of these keys.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum Setting {
    /// Whether others see the visitor's name and icon.
    ShowName(bool),
    /// Whether others can watch the visitor's replays.
    ShowReplays(bool),
}

/// `POST /api/me/settings` (6.7): changes one thing that the visitor shows
/// others. Only a visitor who logged in has a name to show; anyone has
/// replays.
async fn settings(
    req: &mut Request,
    env: &Env,
    visitor: &Visitor,
    now_ms: i64,
) -> Result<Response> {
    let Some(setting) = small_json(req).await? else {
        return error(400, "bad_request", "Malformed setting");
    };
    let db = env.d1("DB")?;
    let user = visitor.uid();
    match setting {
        Setting::ShowName(show) => {
            let new_id = session::new_id()?;
            match users::show_name(&db, user, show, &new_id, now_ms).await? {
                Some(public_id) => {
                    private_json(&json!({ "showName": show, "publicId": public_id }), 200)
                }
                None => error(403, "login_required", "Log in to show a name"),
            }
        }
        Setting::ShowReplays(show) => {
            users::show_replays(&db, user, show, now_ms).await?;
            private_json(&json!({ "showReplays": show }), 200)
        }
    }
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

/// The nearest dates with puzzles before and after a date.
#[derive(Default, Deserialize)]
struct NeighborsRow {
    previous: Option<String>,
    next: Option<String>,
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

    let date_text = date.to_string();
    let db = env.d1("DB")?;
    let results = db
        .batch(vec![
            // Reads the date's rows from the primary key (date, genre, tier).
            db.prepare(
                "SELECT genre, tier, n, difficulty, puzzle FROM daily_puzzles \
                 WHERE date = ?1 ORDER BY genre, tier",
            )
            .bind(&[date_text.as_str().into()])?,
            // Reads one row on each side of them from the same key. Today has
            // no next date, since later puzzles aren't out yet.
            db.prepare(
                "SELECT \
                 (SELECT MAX(date) FROM daily_puzzles WHERE date < ?1) AS previous, \
                 (SELECT MIN(date) FROM daily_puzzles WHERE date > ?1 AND date <= ?2) AS next",
            )
            .bind(&[date_text.as_str().into(), today.to_string().into()])?,
        ])
        .await?;
    let puzzles = rows(&results, 0)?
        .into_iter()
        .map(|row: DailyPuzzleRow| {
            Ok(json!({
                "genre": row.genre,
                "tier": row.tier,
                "n": row.n,
                "difficulty": row.difficulty,
                "puzzle": serde_json::from_str::<Value>(&row.puzzle)?,
            }))
        })
        .collect::<Result<Vec<_>>>()?;
    let neighbors: NeighborsRow = rows(&results, 1)?.pop().unwrap_or_default();

    Response::from_json(&json!({
        "date": date_text,
        // When the date ends and the next one's puzzles come out, in epoch
        // milliseconds. Pages use it to tell whether a date is still today.
        "endsAt": date.ends_at(),
        "previous": neighbors.previous,
        "next": neighbors.next,
        "puzzles": puzzles,
    }))
}

/// The longest body that [`small_json`] reads.
const MAX_SMALL_BODY_BYTES: usize = 1024;

/// The short JSON body of a request, or `None` if it has another one.
async fn small_json<T: DeserializeOwned>(req: &mut Request) -> Result<Option<T>> {
    json_up_to(req, MAX_SMALL_BODY_BYTES).await
}

/// The JSON body of a request, or `None` if it has another one or one of more
/// than `max` bytes.
async fn json_up_to<T: DeserializeOwned>(req: &mut Request, max: usize) -> Result<Option<T>> {
    // Browsers send the length of a string body, so a longer one is refused
    // before it is read into memory.
    let length = req.headers().get("Content-Length")?;
    Ok(
        match length.and_then(|length| length.parse::<usize>().ok()) {
            Some(length) if length <= max => req.json().await.ok(),
            _ => None,
        },
    )
}

/// A JSON response about one player, which no cache may store.
fn private_json(body: &impl Serialize, status: u16) -> Result<Response> {
    let mut response = Response::from_json(body)?.with_status(status);
    response.headers_mut().set("Cache-Control", "no-store")?;
    Ok(response)
}

/// The rows that a batch's statement number `i`, from 0, returned.
fn rows<T: DeserializeOwned>(results: &[D1Result], i: usize) -> Result<Vec<T>> {
    results
        .get(i)
        .map_or_else(|| Ok(Vec::new()), |result| result.results())
}

/// `value` as an SQL value: `None` is NULL. (wasm-bindgen turns `None` into
/// `undefined`, which D1 refuses to bind.)
fn nullable(value: Option<&str>) -> JsValue {
    value.map_or(JsValue::NULL, JsValue::from)
}

/// The date in the query parameter `name`, or `None` without one. Fails when
/// its value isn't a date.
fn date_param(url: &Url, name: &str) -> Result<Option<Date>, ()> {
    match url.query_pairs().find(|(key, _)| key == name) {
        Some((_, value)) => Date::parse(&value).map(Some).ok_or(()),
        None => Ok(None),
    }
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
