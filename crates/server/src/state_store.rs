//! What login needs to remember between sending the player to the provider and
//! their coming back (docs/design.md, section 7, `oauth_states`): a few words
//! under a random key, for Google, and atrium's `StateStore`, for Bluesky.

use atrium_common::store::Store;
use atrium_oauth::store::state::{InternalStateData, StateStore};
use send_wrapper::SendWrapper;
use std::fmt;
use worker::D1Database;

/// How long a login may take, from `/oauth/login` to `/oauth/callback`.
pub const STATE_TTL_MS: i64 = 10 * 60 * 1000;

/// Stores `data` under `key`, for as long as a login may take.
pub async fn remember(db: &D1Database, key: &str, data: &str, now_ms: i64) -> worker::Result<()> {
    let expires_at = ((now_ms + STATE_TTL_MS) as f64).into();
    // Logins that were never finished leave their state behind. Each new
    // login clears the expired ones, reading them from the expiry index.
    db.batch(vec![
        db.prepare("DELETE FROM oauth_states WHERE expires_at <= ?1")
            .bind(&[(now_ms as f64).into()])?,
        db.prepare("INSERT INTO oauth_states (key, data, expires_at) VALUES (?1, ?2, ?3)")
            .bind(&[key.into(), data.into(), expires_at])?,
    ])
    .await?;
    Ok(())
}

/// Takes out what [`remember`] stored under `key`, if the login didn't take too
/// long. Nobody can take it again.
pub async fn take(db: &D1Database, key: &str, now_ms: i64) -> worker::Result<Option<String>> {
    db.prepare("DELETE FROM oauth_states WHERE key = ?1 AND expires_at > ?2 RETURNING data")
        .bind(&[key.into(), (now_ms as f64).into()])?
        .first(Some("data"))
        .await
}

/// atrium's login states in the `oauth_states` table.
pub struct D1StateStore {
    // TODO(atrium): atrium-oauth requires `Send + Sync` stores even on
    // wasm32, and a D1 handle is neither. A Worker isolate runs on one
    // thread, so `SendWrapper` never panics here. Remove it when atrium
    // relaxes the bound on wasm32 (docs/design.md, section 10).
    db: SendWrapper<D1Database>,
    now_ms: i64,
}

impl D1StateStore {
    /// A store on `db` for a request that arrived at `now_ms`.
    pub fn new(db: D1Database, now_ms: i64) -> Self {
        Self {
            db: SendWrapper::new(db),
            now_ms,
        }
    }
}

/// A D1 or JSON error, as text: worker's errors hold JavaScript values, which
/// atrium can't carry.
#[derive(Debug)]
pub struct StoreError(String);

impl fmt::Display for StoreError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "state store: {}", self.0)
    }
}

impl std::error::Error for StoreError {}

impl From<worker::Error> for StoreError {
    fn from(e: worker::Error) -> Self {
        Self(e.to_string())
    }
}

impl From<serde_json::Error> for StoreError {
    fn from(e: serde_json::Error) -> Self {
        Self(e.to_string())
    }
}

impl Store<String, InternalStateData> for D1StateStore {
    type Error = StoreError;

    async fn get(&self, key: &String) -> Result<Option<InternalStateData>, StoreError> {
        let data: Option<String> = self
            .db
            .prepare("SELECT data FROM oauth_states WHERE key = ?1 AND expires_at > ?2")
            .bind(&[key.into(), (self.now_ms as f64).into()])?
            .first(Some("data"))
            .await?;
        Ok(data.map(|data| serde_json::from_str(&data)).transpose()?)
    }

    async fn set(&self, key: String, value: InternalStateData) -> Result<(), StoreError> {
        let data = serde_json::to_string(&value)?;
        Ok(remember(&self.db, &key, &data, self.now_ms).await?)
    }

    async fn del(&self, key: &String) -> Result<(), StoreError> {
        self.db
            .prepare("DELETE FROM oauth_states WHERE key = ?1")
            .bind(&[key.into()])?
            .run()
            .await?;
        Ok(())
    }

    async fn clear(&self) -> Result<(), StoreError> {
        self.db.prepare("DELETE FROM oauth_states").run().await?;
        Ok(())
    }
}

impl StateStore for D1StateStore {}
