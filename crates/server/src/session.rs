//! The session cookie on requests and responses (docs/design.md, section
//! 4.1). daily-core signs and checks it; this module reads it from a request,
//! makes a new user id when there is none, and sets it on the response.

use daily_core::session::{COOKIE_NAME, Session, cookie, set_cookie};
use worker::{Env, Request, Response, Result};

/// The keys that sign session cookies: `SESSION_SECRET`, and while it is
/// being rotated, `SESSION_SECRET_PREVIOUS`.
pub struct Keys {
    current: String,
    previous: Option<String>,
}

impl Keys {
    /// The keys from the Worker's secrets.
    pub fn from_env(env: &Env) -> Result<Self> {
        Ok(Self {
            current: env.secret("SESSION_SECRET")?.to_string(),
            previous: env
                .secret("SESSION_SECRET_PREVIOUS")
                .ok()
                .map(|key| key.to_string()),
        })
    }

    /// The keys a cookie may be signed with, the current one first.
    fn all(&self) -> Vec<&[u8]> {
        std::iter::once(self.current.as_bytes())
            .chain(self.previous.as_deref().map(str::as_bytes))
            .collect()
    }
}

/// The browser making a request: the user its session cookie names, or a
/// new anonymous user if it has no valid cookie.
pub struct Visitor {
    session: Session,
    /// Whether the response must set the cookie: for a new user, a cookie
    /// that is getting old or one signed with the previous key, and after a
    /// login or logout changes the user.
    issue: bool,
    /// Whether the request came without a valid cookie, so the user id is
    /// brand new and the database can't know it yet.
    new: bool,
}

impl Visitor {
    /// The visitor that `req` comes from, at `now_ms`. Checks the cookie's
    /// signature only; the database isn't read.
    pub fn of(req: &Request, keys: &Keys, now_ms: i64) -> Result<Self> {
        let header = req.headers().get("Cookie")?.unwrap_or_default();
        let session = cookie(&header, COOKIE_NAME)
            .and_then(|value| Session::verify(value, &keys.all(), now_ms));
        Ok(match session {
            Some((session, key)) if key == 0 && !session.is_stale(now_ms) => Self {
                session,
                issue: false,
                new: false,
            },
            Some((session, _)) => Self {
                session: Session::new(session.uid, now_ms),
                issue: true,
                new: false,
            },
            None => Self {
                session: Session::new(new_id()?, now_ms),
                issue: true,
                new: true,
            },
        })
    }

    /// The visitor's user id.
    pub fn uid(&self) -> &str {
        &self.session.uid
    }

    /// Whether the visitor came without a valid cookie and got a new id.
    pub fn is_new(&self) -> bool {
        self.new
    }

    /// Makes the browser the user `uid` from now on.
    pub fn become_user(&mut self, uid: String, now_ms: i64) {
        self.session = Session::new(uid, now_ms);
        self.issue = true;
    }

    /// Sets the cookie on `response` if it has to change. A response that
    /// sets a cookie must not be stored by any cache.
    pub fn set_cookie(&self, response: &mut Response, keys: &Keys) -> Result<()> {
        if self.issue {
            let headers = response.headers_mut();
            headers.append(
                "Set-Cookie",
                &set_cookie(&self.session.sign(keys.current.as_bytes())),
            )?;
            headers.set("Cache-Control", "no-store")?;
        }
        Ok(())
    }
}

/// A new random id, for a user or another row.
pub fn new_id() -> Result<String> {
    let mut bytes = [0u8; 16];
    getrandom::getrandom(&mut bytes).map_err(|e| worker::Error::RustError(e.to_string()))?;
    Ok(daily_core::new_id(bytes))
}
