//! What logging in is with every provider (docs/design.md, sections 4.3, 4.4
//! and 4.6): what the Worker remembers while the player is at the provider,
//! where the browser goes afterwards, and which user it is from then on.

use daily_core::login::{self, Link, Login};
use serde::{Deserialize, Serialize};
use worker::{D1Database, Env, Response, Result, Url};

use crate::plays;
use crate::session::{self, Visitor};
use crate::users::{self, Identity};

/// Where the settings list the player's logins, and where they add one.
const SETTINGS: &str = "/settings#account";

/// The site's address, from the `PUBLIC_URL` var (docs/design.md, section 9).
pub struct Site {
    /// The origin, without a trailing slash.
    pub origin: String,
}

impl Site {
    pub fn from_env(env: &Env) -> Result<Self> {
        let url = env.var("PUBLIC_URL")?.to_string();
        Ok(Self {
            origin: url.trim_end_matches('/').to_string(),
        })
    }

    /// The absolute URL of a path on the site.
    pub fn url(&self, path: &str) -> String {
        format!("{}{path}", self.origin)
    }
}

/// A login that has started: what the Worker remembers while the player is at
/// the provider.
#[derive(Deserialize, Serialize)]
pub struct Pending {
    /// Where to send the browser afterwards.
    #[serde(rename = "r")]
    return_to: String,
    /// The user whose browser started the login.
    #[serde(rename = "u")]
    uid: String,
    /// Whether the player is adding the account to that user, rather than
    /// logging in with it (section 4.4).
    #[serde(rename = "l", default)]
    link: bool,
}

impl Pending {
    /// A login that `visitor` starts at `url`, whose `returnTo` says where to
    /// go afterwards.
    pub fn login(visitor: &Visitor, url: &Url) -> Self {
        Self {
            return_to: login::return_to(query_param(url, "returnTo").as_deref()).to_string(),
            uid: visitor.uid().to_string(),
            link: false,
        }
    }

    /// A login that `visitor` starts in the settings, to add it to their user.
    pub fn link(visitor: &Visitor) -> Self {
        Self {
            return_to: SETTINGS.to_string(),
            uid: visitor.uid().to_string(),
            link: true,
        }
    }

    /// Whether the login started in `visitor`'s browser. It must come back to
    /// the same one, so nobody can log someone else in to their own account by
    /// sending them a callback link.
    pub fn is_from(&self, visitor: &Visitor) -> bool {
        self.uid == visitor.uid()
    }
}

/// Why a login failed, as the page where it started explains it.
#[derive(Clone, Copy)]
pub enum Failure {
    /// The handle doesn't lead to an account.
    Handle,
    /// The player declined at the provider.
    Cancelled,
    /// The account to add belongs to another user.
    Taken,
    /// Anything else. Trying again usually works.
    Failed,
}

impl Failure {
    fn code(self) -> &'static str {
        match self {
            Self::Handle => "handle",
            Self::Cancelled => "cancelled",
            Self::Taken => "taken",
            Self::Failed => "failed",
        }
    }
}

/// Sends the browser back to the page where the login started, which explains
/// `failure` and offers to try again, with the same handle and the same page to
/// return to. That is the login page when `pending` is lost.
pub fn failed(
    site: &Site,
    pending: Option<&Pending>,
    failure: Failure,
    handle: Option<&str>,
) -> Result<Response> {
    let (page, return_to) = match pending {
        Some(pending) if pending.link => (SETTINGS, "/"),
        Some(pending) => ("/login", pending.return_to.as_str()),
        None => ("/login", "/"),
    };
    let mut url = Url::parse(&site.url(page))?;
    {
        let mut query = url.query_pairs_mut();
        query.append_pair("error", failure.code());
        if let Some(handle) = handle.filter(|handle| !handle.is_empty()) {
            query.append_pair("handle", handle);
        }
        if return_to != "/" {
            query.append_pair("returnTo", return_to);
        }
    }
    redirect(&url)
}

/// A redirect that no cache keeps. (`Response::redirect` makes a response
/// whose headers can't change, which leaves no room for the cookie.)
pub fn redirect(url: &Url) -> Result<Response> {
    Ok(Response::builder()
        .with_status(302)
        .with_header("Location", url.as_str())?
        .with_header("Cache-Control", "no-store")?
        .empty())
}

/// The value of the query parameter `name` in `url`.
pub fn query_param(url: &Url, name: &str) -> Option<String> {
    url.query_pairs()
        .find(|(key, _)| key == name)
        .map(|(_, value)| value.into_owned())
}

/// Finishes a login that led to `identity`: changes who the browser is, or adds
/// the identity to its user (section 4.4), and sends it back where it was.
pub async fn finish(
    db: &D1Database,
    site: &Site,
    pending: &Pending,
    visitor: &mut Visitor,
    identity: &Identity,
    now_ms: i64,
) -> Result<Response> {
    if pending.link {
        if let Err(failure) = add(db, visitor, identity, now_ms).await? {
            return failed(site, Some(pending), failure, None);
        }
    } else {
        sign_in(db, visitor, identity, now_ms).await?;
    }
    redirect(&Url::parse(&site.url(&pending.return_to))?)
}

/// Links `identity` to the browser's user, or switches the browser to the
/// user it belongs to.
async fn sign_in(
    db: &D1Database,
    visitor: &mut Visitor,
    identity: &Identity,
    now_ms: i64,
) -> Result<()> {
    let owner = users::owner(db, &identity.provider, &identity.subject).await?;
    let logged_in = owner.as_deref() == Some(visitor.uid())
        || !users::identities(db, visitor.uid()).await?.is_empty();
    match login::login(visitor.uid(), logged_in, owner.as_deref()) {
        Login::Same => users::refresh(db, identity, now_ms).await,
        Login::Switch { to, merge } => {
            users::refresh(db, identity, now_ms).await?;
            if merge {
                plays::merge(db, visitor.uid(), &to).await?;
            }
            visitor.become_user(to, now_ms);
            Ok(())
        }
        Login::Attach => {
            let owner = users::attach(db, visitor.uid(), identity, now_ms).await?;
            if owner != visitor.uid() {
                // Another login stored the identity first. Theirs stands, and
                // this browser's plays move over, as when switching.
                plays::merge(db, visitor.uid(), &owner).await?;
                visitor.become_user(owner, now_ms);
            }
            Ok(())
        }
        Login::Fresh => {
            let owner = users::attach(db, &session::new_id()?, identity, now_ms).await?;
            visitor.become_user(owner, now_ms);
            Ok(())
        }
    }
}

/// Adds `identity` to the browser's user, unless it can't be theirs.
async fn add(
    db: &D1Database,
    visitor: &Visitor,
    identity: &Identity,
    now_ms: i64,
) -> Result<Result<(), Failure>> {
    let owner = users::owner(db, &identity.provider, &identity.subject).await?;
    let has_one = users::identities(db, visitor.uid())
        .await?
        .iter()
        .any(|other| other.provider == identity.provider);
    match login::link(visitor.uid(), has_one, owner.as_deref()) {
        Link::Same => users::refresh(db, identity, now_ms).await.map(Ok),
        Link::Attach => {
            let owner = users::attach(db, visitor.uid(), identity, now_ms).await?;
            // Another login can have stored the identity first.
            Ok(if owner == visitor.uid() {
                Ok(())
            } else {
                Err(Failure::Taken)
            })
        }
        Link::Taken => Ok(Err(Failure::Taken)),
        // The settings offer only the providers that the player lacks, so this
        // takes two pages open at once.
        Link::Full => Ok(Err(Failure::Failed)),
    }
}

/// `POST /oauth/logout`: the browser becomes a new anonymous user. The old
/// user keeps its identities, so logging in again returns to it.
pub fn logout(visitor: &mut Visitor, now_ms: i64) -> Result<Response> {
    visitor.become_user(session::new_id()?, now_ms);
    Ok(Response::empty()?.with_status(204))
}
