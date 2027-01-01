//! Users, the identities they log in with, and what they show others
//! (docs/design.md, sections 4.4, 6.7 and 7): the `users` and `identities`
//! tables.

use serde::{Deserialize, Serialize};
use worker::{D1Database, D1PreparedStatement, Result};

use crate::{nullable, rows};

/// The provider of AT Protocol identities: Bluesky and every other service
/// on the AT Protocol. The subject is the account's DID.
pub const ATPROTO: &str = "atproto";

/// The provider of Google accounts. The subject is the account's id, which
/// Google gives every site alike, so only the player may see it.
pub const GOOGLE: &str = "google";

/// One identity a user logs in with, as `/api/me` lists it.
#[derive(Debug, Deserialize, Serialize)]
pub struct Identity {
    /// The provider's id: [`ATPROTO`] or [`GOOGLE`].
    pub provider: String,
    /// The account's permanent id at the provider: for `atproto`, its DID.
    pub subject: String,
    /// The account's name at the provider, as it was at the last login. For
    /// `atproto`, the handle, if it was verified. A Google account has none.
    pub handle: Option<String>,
}

/// The identities of `user`, oldest first. Reads the
/// `identities_user` index: as many rows as the user has identities.
pub async fn identities(db: &D1Database, user: &str) -> Result<Vec<Identity>> {
    identities_of(db, user)?.all().await?.results()
}

fn identities_of(db: &D1Database, user: &str) -> Result<D1PreparedStatement> {
    db.prepare(
        "SELECT provider, subject, handle FROM identities \
         WHERE user_id = ?1 ORDER BY created_at",
    )
    .bind(&[user.into()])
}

/// What a user chose to show others.
#[derive(Default, Deserialize)]
pub struct Shown {
    /// 1 for their name and icon, 0 for Anonymous, and `None` until they
    /// choose, when others see Anonymous too.
    show_name: Option<u8>,
    /// The id others know them by, once they have chosen about their name.
    pub public_id: Option<String>,
    /// 1 if others can watch their replays, 0 if only they can, and `None`
    /// until they choose, when only they can too.
    show_replays: Option<u8>,
}

impl Shown {
    /// Whether others see the user's name and icon, or `None` until they
    /// choose.
    pub fn name(&self) -> Option<bool> {
        self.show_name.map(|show| show == 1)
    }

    /// Whether others can watch the user's replays, or `None` until they
    /// choose.
    pub fn replays(&self) -> Option<bool> {
        self.show_replays.map(|show| show == 1)
    }
}

/// The identities of `user`, oldest first, and what they chose to show
/// others. Reads a row for each identity, and the user's own.
pub async fn account(db: &D1Database, user: &str) -> Result<(Vec<Identity>, Shown)> {
    let results = db
        .batch(vec![
            identities_of(db, user)?,
            db.prepare("SELECT show_name, public_id, show_replays FROM users WHERE id = ?1")
                .bind(&[user.into()])?,
        ])
        .await?;
    let identities = rows(&results, 0)?;
    // A user without a row hasn't chosen.
    let shown = rows(&results, 1)?.pop().unwrap_or_default();
    Ok((identities, shown))
}

/// Shows `user`'s name and icon to others, or hides them, and returns the id
/// others know them by: `new_id` after the first choice, and the same one ever
/// after. Returns `None`, and stores nothing, for a user without a login that
/// has a name.
pub async fn show_name(
    db: &D1Database,
    user: &str,
    show: bool,
    new_id: &str,
    now_ms: i64,
) -> Result<Option<String>> {
    db.prepare(
        "UPDATE users SET show_name = ?2, public_id = COALESCE(public_id, ?3), \
         updated_at = ?4 \
         WHERE id = ?1 \
         AND EXISTS (SELECT 1 FROM identities WHERE user_id = ?1 AND provider = ?5) \
         RETURNING public_id",
    )
    .bind(&[
        user.into(),
        f64::from(u8::from(show)).into(),
        new_id.into(),
        (now_ms as f64).into(),
        ATPROTO.into(),
    ])?
    .first(Some("public_id"))
    .await
}

/// Lets others watch `user`'s replays, or keeps them to the user, who may not
/// have logged in. Like a first play, the choice creates the user's row if it
/// doesn't exist yet.
pub async fn show_replays(db: &D1Database, user: &str, show: bool, now_ms: i64) -> Result<()> {
    db.prepare(
        "INSERT INTO users (id, created_at, updated_at, show_replays) \
         VALUES (?1, ?2, ?2, ?3) \
         ON CONFLICT (id) DO UPDATE \
         SET show_replays = excluded.show_replays, updated_at = excluded.updated_at",
    )
    .bind(&[
        user.into(),
        (now_ms as f64).into(),
        f64::from(u8::from(show)).into(),
    ])?
    .run()
    .await?;
    Ok(())
}

/// The user that an identity belongs to, if any. Reads one row from the
/// primary key.
pub async fn owner(db: &D1Database, provider: &str, subject: &str) -> Result<Option<String>> {
    db.prepare("SELECT user_id FROM identities WHERE provider = ?1 AND subject = ?2")
        .bind(&[provider.into(), subject.into()])?
        .first(Some("user_id"))
        .await
}

/// Gives `user` the identity, creating the user's row if it doesn't exist
/// yet (the row is created lazily, section 4.1). Returns the user the
/// identity belongs to afterwards: `user`, unless another login gave the
/// identity to someone else in the meantime. Either way, the identity's
/// handle is refreshed.
pub async fn attach(
    db: &D1Database,
    user: &str,
    identity: &Identity,
    now_ms: i64,
) -> Result<String> {
    let now = (now_ms as f64).into();
    let results = db
        .batch(vec![
            db.prepare(
                "INSERT INTO users (id, created_at, updated_at) VALUES (?1, ?2, ?2) \
                 ON CONFLICT (id) DO NOTHING",
            )
            .bind(&[user.into(), now])?,
            db.prepare(
                "INSERT INTO identities \
                 (provider, subject, user_id, handle, created_at, updated_at) \
                 VALUES (?1, ?2, ?3, ?4, ?5, ?5) \
                 ON CONFLICT (provider, subject) \
                 DO UPDATE SET handle = excluded.handle, updated_at = excluded.updated_at \
                 RETURNING user_id",
            )
            .bind(&[
                identity.provider.as_str().into(),
                identity.subject.as_str().into(),
                user.into(),
                nullable(identity.handle.as_deref()),
                (now_ms as f64).into(),
            ])?,
        ])
        .await?;

    #[derive(Deserialize)]
    struct Owner {
        user_id: String,
    }
    results
        .get(1)
        .map(|result| result.results::<Owner>())
        .transpose()?
        .and_then(|owners| owners.into_iter().next())
        .map(|owner| owner.user_id)
        .ok_or_else(|| worker::Error::RustError("the identity was not stored".into()))
}

/// Refreshes the handle of an identity that already belongs to a user.
pub async fn refresh(db: &D1Database, identity: &Identity, now_ms: i64) -> Result<()> {
    db.prepare(
        "UPDATE identities SET handle = ?1, updated_at = ?2 \
         WHERE provider = ?3 AND subject = ?4",
    )
    .bind(&[
        nullable(identity.handle.as_deref()),
        (now_ms as f64).into(),
        identity.provider.as_str().into(),
        identity.subject.as_str().into(),
    ])?
    .run()
    .await?;
    Ok(())
}
