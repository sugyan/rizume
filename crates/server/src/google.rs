//! Google login (docs/design.md, section 4.6), by OpenID Connect: the player
//! picks an account on Google's page, Google sends them back with a code, and
//! the Worker exchanges the code for an ID token, which names the account.
//!
//! Login asks for the `openid` scope only. So the site learns the account's id,
//! and neither its name nor its email address. The access token that comes
//! along is never read.

use daily_core::google;
use serde::{Deserialize, Serialize};
use worker::{
    Env, Fetch, Headers, Method, Request, RequestInit, Response, Result, Url, console_warn,
};

use crate::login::{Failure, Pending, Site, failed, finish, query_param, redirect};
use crate::session::{self, Visitor};
use crate::state_store;
use crate::users::{GOOGLE, Identity};

/// Google's page where the player picks an account.
const AUTHORIZATION_ENDPOINT: &str = "https://accounts.google.com/o/oauth2/v2/auth";

/// Where Google exchanges a code for tokens.
const TOKEN_ENDPOINT: &str = "https://oauth2.googleapis.com/token";

/// The site as Google knows it, from the `GOOGLE_CLIENT_ID` and
/// `GOOGLE_CLIENT_SECRET` secrets (docs/design.md, section 9).
struct Client {
    id: String,
    secret: String,
    /// Where Google sends the player back. It must be one of the addresses that
    /// the client has at Google, to the letter.
    redirect_uri: String,
}

impl Client {
    fn from_env(env: &Env, site: &Site) -> Result<Self> {
        Ok(Self {
            id: env.secret("GOOGLE_CLIENT_ID")?.to_string(),
            secret: env.secret("GOOGLE_CLIENT_SECRET")?.to_string(),
            redirect_uri: site.url("/oauth/google/callback"),
        })
    }

    /// The id of the account that the player picked, for the `code` that Google
    /// sent them back with. `nonce` is what the login sent.
    async fn account(&self, code: &str, nonce: &str, now_ms: i64) -> Result<String> {
        let body = serde_html_form::to_string([
            ("grant_type", "authorization_code"),
            ("code", code),
            ("client_id", &self.id),
            ("client_secret", &self.secret),
            ("redirect_uri", &self.redirect_uri),
        ])
        .map_err(|e| worker::Error::RustError(e.to_string()))?;
        let headers = Headers::new();
        headers.set("Content-Type", "application/x-www-form-urlencoded")?;
        let mut init = RequestInit::new();
        init.with_method(Method::Post)
            .with_headers(headers)
            .with_body(Some(body.into()));
        let request = Request::new_with_init(TOKEN_ENDPOINT, &init)?;
        let mut response = Fetch::Request(request).send().await?;

        let status = response.status_code();
        let tokens: Tokens = response.json().await?;
        let Some(id_token) = tokens.id_token else {
            let error = tokens.error.unwrap_or_default();
            return Err(worker::Error::RustError(format!(
                "Google gave no ID token: {status} {error}"
            )));
        };
        google::account(&id_token, &self.id, nonce, now_ms).map_err(|refusal| {
            worker::Error::RustError(format!("the ID token is refused: {refusal:?}"))
        })
    }
}

/// Google's answer to the exchange of a code.
#[derive(Deserialize)]
struct Tokens {
    id_token: Option<String>,
    /// Why there is none, such as `invalid_client`.
    error: Option<String>,
}

/// What a login remembers while the player is at Google.
#[derive(Deserialize, Serialize)]
struct State {
    #[serde(flatten)]
    pending: Pending,
    /// A random value that the ID token has to repeat, so that a token or a
    /// code from any other login is no use in this one.
    #[serde(rename = "n")]
    nonce: String,
}

/// The key of a login's state in `oauth_states`, where atrium keeps its own.
fn state_key(state: &str) -> String {
    format!("google:{state}")
}

/// `GET /oauth/google/login?returnTo=…`: sends the player to Google.
pub async fn login(req: &Request, env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    start(env, Pending::login(visitor, &req.url()?), now_ms).await
}

/// `POST /oauth/google/link`: does what [`login`] does, to add the account to
/// the visitor's user (section 4.4). It is a POST for the reason that
/// `oauth::link` has.
pub async fn link(env: &Env, visitor: &Visitor, now_ms: i64) -> Result<Response> {
    let response = start(env, Pending::link(visitor), now_ms).await?;
    // The browser has to go on with a GET.
    Ok(response.with_status(303))
}

/// Sends the player to Google's page, to pick an account.
async fn start(env: &Env, pending: Pending, now_ms: i64) -> Result<Response> {
    let site = Site::from_env(env)?;
    let client = match Client::from_env(env, &site) {
        Ok(client) => client,
        Err(e) => {
            // A preview may lack the secrets (docs/design.md, section 9.1).
            console_warn!("google login: {e}");
            return failed(&site, Some(&pending), Failure::Failed, None);
        }
    };
    let state = session::new_id()?;
    let nonce = session::new_id()?;
    let url = Url::parse_with_params(
        AUTHORIZATION_ENDPOINT,
        [
            ("client_id", client.id.as_str()),
            ("redirect_uri", &client.redirect_uri),
            ("response_type", "code"),
            ("scope", "openid"),
            ("state", &state),
            ("nonce", &nonce),
            // Google would otherwise take the account without a word when the
            // browser has only one, and the site can't say which one it was.
            ("prompt", "select_account"),
        ],
    )?;
    state_store::remember(
        &env.d1("DB")?,
        &state_key(&state),
        &serde_json::to_string(&State { pending, nonce })?,
        now_ms,
    )
    .await?;
    redirect(&url)
}

/// `GET /oauth/google/callback`: finishes the login, links the account to the
/// browser's user (section 4.4) and sends the browser back where it was.
pub async fn callback(
    req: &Request,
    env: &Env,
    visitor: &mut Visitor,
    now_ms: i64,
) -> Result<Response> {
    let site = Site::from_env(env)?;
    let db = env.d1("DB")?;
    let url = req.url()?;

    let state = match query_param(&url, "state") {
        Some(state) => state_store::take(&db, &state_key(&state), now_ms).await?,
        None => None,
    };
    let Some(State { pending, nonce }) = state.and_then(|state| serde_json::from_str(&state).ok())
    else {
        return failed(&site, None, Failure::Failed, None);
    };
    if !pending.is_from(visitor) {
        console_warn!("google callback: the login started in another browser");
        return failed(&site, Some(&pending), Failure::Failed, None);
    }
    let Some(code) = query_param(&url, "code") else {
        // Google sends `error` instead when the player declined or the request
        // was wrong.
        let error = query_param(&url, "error").unwrap_or_default();
        let failure = if error == "access_denied" {
            Failure::Cancelled
        } else {
            console_warn!("google callback: {error}");
            Failure::Failed
        };
        return failed(&site, Some(&pending), failure, None);
    };

    let client = Client::from_env(env, &site)?;
    let subject = match client.account(&code, &nonce, now_ms).await {
        Ok(account) => account,
        Err(e) => {
            console_warn!("google callback: {e}");
            return failed(&site, Some(&pending), Failure::Failed, None);
        }
    };
    let identity = Identity {
        provider: GOOGLE.to_string(),
        subject,
        handle: None,
    };
    finish(&db, &site, &pending, visitor, &identity, now_ms).await
}
