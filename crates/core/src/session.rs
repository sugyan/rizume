//! The session cookie (docs/design.md, section 4.1): which user a browser
//! is, signed so that the Worker can trust it without reading the database.
//!
//! Every visitor gets a user id without signing up. The cookie carries only
//! that id and its own lifetime; whether the user has logged in is in the
//! database (section 4.4), so logging in on another device or linking
//! another account never needs the cookie to change.
//!
//! The value is `base64url(payload) "." base64url(HMAC-SHA256(key,
//! base64url(payload)))`, where the payload is the JSON of [`Session`].

use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;

/// The cookie's name. Brand-neutral, like every name players never see.
pub const COOKIE_NAME: &str = "session";

/// Milliseconds in one day.
const DAY_MS: i64 = 24 * 60 * 60 * 1000;

/// How long a cookie lasts: 400 days, the longest browsers keep one.
pub const MAX_AGE_MS: i64 = 400 * DAY_MS;

/// A cookie older than this is issued again, so that an active player's
/// cookie never runs out.
pub const REISSUE_AFTER_MS: i64 = 30 * DAY_MS;

/// The payload's version. A payload with any other version is rejected.
const VERSION: u32 = 1;

/// The longest cookie value [`Session::verify`] looks at. A real one is
/// about 150 bytes; anything much longer is rejected before any work.
const MAX_VALUE_LEN: usize = 512;

type HmacSha256 = Hmac<Sha256>;

/// What the session cookie says: which user this browser is, and when the
/// cookie was issued and runs out.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Session {
    v: u32,
    /// The user's id, as [`crate::new_id`] makes it.
    pub uid: String,
    /// When the cookie was issued, epoch ms.
    pub iat: i64,
    /// When the cookie runs out, epoch ms.
    pub exp: i64,
}

impl Session {
    /// A new cookie for `uid`, issued at `now_ms`.
    pub fn new(uid: String, now_ms: i64) -> Self {
        Self {
            v: VERSION,
            uid,
            iat: now_ms,
            exp: now_ms + MAX_AGE_MS,
        }
    }

    /// The cookie value, signed with `key`.
    pub fn sign(&self, key: &[u8]) -> String {
        let payload = URL_SAFE_NO_PAD
            .encode(serde_json::to_vec(self).expect("a session always serializes to JSON"));
        let mac = URL_SAFE_NO_PAD.encode(mac(key, &payload).finalize().into_bytes());
        format!("{payload}.{mac}")
    }

    /// Reads a cookie value that one of `keys` signed, if it is valid at
    /// `now_ms`. Returns the session and the index of the key that signed
    /// it, so the caller can issue the cookie again under the current key.
    pub fn verify(value: &str, keys: &[&[u8]], now_ms: i64) -> Option<(Self, usize)> {
        if value.len() > MAX_VALUE_LEN {
            return None;
        }
        let (payload, signature) = value.split_once('.')?;
        let signature = URL_SAFE_NO_PAD.decode(signature).ok()?;
        let key = keys
            .iter()
            .position(|key| mac(key, payload).verify_slice(&signature).is_ok())?;
        let session: Self = serde_json::from_slice(&URL_SAFE_NO_PAD.decode(payload).ok()?).ok()?;
        let valid = session.v == VERSION
            && crate::is_id(&session.uid)
            && session.iat <= now_ms + DAY_MS
            && now_ms < session.exp;
        valid.then_some((session, key))
    }

    /// Whether the cookie should be issued again at `now_ms`, with a new
    /// lifetime, so that it doesn't run out.
    pub fn is_stale(&self, now_ms: i64) -> bool {
        now_ms - self.iat >= REISSUE_AFTER_MS
    }
}

fn mac(key: &[u8], payload: &str) -> HmacSha256 {
    let mut mac = HmacSha256::new_from_slice(key).expect("HMAC takes keys of any length");
    mac.update(payload.as_bytes());
    mac
}

/// The `Set-Cookie` header value that stores `value` as the session cookie.
///
/// `HttpOnly` keeps it from scripts. `SameSite=Lax` still sends it when the
/// authorization server redirects back to `/oauth/callback`, which a strict
/// cookie would not.
pub fn set_cookie(value: &str) -> String {
    format!(
        "{COOKIE_NAME}={value}; Max-Age={}; Path=/; HttpOnly; Secure; SameSite=Lax",
        MAX_AGE_MS / 1000
    )
}

/// The value of the cookie `name` in a `Cookie` request header, if any.
pub fn cookie<'a>(header: &'a str, name: &str) -> Option<&'a str> {
    header.split(';').find_map(|pair| {
        let (key, value) = pair.split_once('=')?;
        (key.trim() == name).then(|| value.trim())
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEY: &[u8] = b"current key";
    const OLD_KEY: &[u8] = b"previous key";
    const UID: &str = "0123456789abcdef0123456789abcdef";
    /// 2026-12-14 00:00 UTC.
    const NOW: i64 = 1_797_206_400_000;

    fn session() -> Session {
        Session::new(UID.to_string(), NOW)
    }

    #[test]
    fn a_signed_cookie_verifies() {
        let value = session().sign(KEY);
        assert_eq!(Session::verify(&value, &[KEY], NOW), Some((session(), 0)));
    }

    #[test]
    fn the_previous_key_still_verifies() {
        let value = session().sign(OLD_KEY);
        assert_eq!(
            Session::verify(&value, &[KEY, OLD_KEY], NOW),
            Some((session(), 1))
        );
        assert_eq!(Session::verify(&value, &[KEY], NOW), None);
    }

    #[test]
    fn a_tampered_cookie_does_not_verify() {
        let value = session().sign(KEY);
        let (_, signature) = value.split_once('.').unwrap();
        let mut other = session();
        other.uid = "fedcba9876543210fedcba9876543210".to_string();
        let forged = format!("{}.{signature}", other.sign(KEY).split_once('.').unwrap().0);
        assert_eq!(Session::verify(&forged, &[KEY], NOW), None);

        // Flipping any character of the signature breaks it.
        for i in 0..signature.len() {
            let mut bytes = signature.as_bytes().to_vec();
            bytes[i] = if bytes[i] == b'A' { b'B' } else { b'A' };
            let changed = format!(
                "{}.{}",
                value.split_once('.').unwrap().0,
                String::from_utf8(bytes).unwrap()
            );
            assert_eq!(Session::verify(&changed, &[KEY], NOW), None, "{changed}");
        }
    }

    #[test]
    fn malformed_values_do_not_verify() {
        for value in [
            "",
            ".",
            "no-dot",
            "a.b.c",
            "!!!.???",
            &"a".repeat(MAX_VALUE_LEN + 1),
        ] {
            assert_eq!(Session::verify(value, &[KEY], NOW), None, "{value:?}");
        }
    }

    /// A cookie signed with `KEY` whose payload is `json`.
    fn signed_payload(json: &str) -> String {
        let payload = URL_SAFE_NO_PAD.encode(json);
        let mac = URL_SAFE_NO_PAD.encode(mac(KEY, &payload).finalize().into_bytes());
        format!("{payload}.{mac}")
    }

    #[test]
    fn a_signed_but_invalid_payload_is_rejected() {
        let exp = NOW + MAX_AGE_MS;
        for json in [
            // Another version.
            format!(r#"{{"v":2,"uid":"{UID}","iat":{NOW},"exp":{exp}}}"#),
            // Not an id.
            format!(r#"{{"v":1,"uid":"alice","iat":{NOW},"exp":{exp}}}"#),
            // Missing fields, or not JSON at all.
            format!(r#"{{"v":1,"uid":"{UID}"}}"#),
            "not json".to_string(),
        ] {
            assert_eq!(
                Session::verify(&signed_payload(&json), &[KEY], NOW),
                None,
                "{json}"
            );
        }
        let valid = format!(r#"{{"v":1,"uid":"{UID}","iat":{NOW},"exp":{exp}}}"#);
        assert!(Session::verify(&signed_payload(&valid), &[KEY], NOW).is_some());
    }

    #[test]
    fn an_expired_cookie_is_rejected() {
        let value = session().sign(KEY);
        assert!(Session::verify(&value, &[KEY], NOW + MAX_AGE_MS - 1).is_some());
        assert_eq!(Session::verify(&value, &[KEY], NOW + MAX_AGE_MS), None);
    }

    #[test]
    fn a_cookie_from_the_future_is_rejected() {
        // A day of clock skew is tolerated, nothing more.
        let value = Session::new(UID.to_string(), NOW + DAY_MS).sign(KEY);
        assert!(Session::verify(&value, &[KEY], NOW).is_some());
        let value = Session::new(UID.to_string(), NOW + DAY_MS + 1).sign(KEY);
        assert_eq!(Session::verify(&value, &[KEY], NOW), None);
    }

    #[test]
    fn a_month_old_cookie_is_stale() {
        let session = session();
        assert!(!session.is_stale(NOW));
        assert!(!session.is_stale(NOW + REISSUE_AFTER_MS - 1));
        assert!(session.is_stale(NOW + REISSUE_AFTER_MS));
    }

    #[test]
    fn set_cookie_lasts_400_days() {
        assert_eq!(
            set_cookie("abc.def"),
            "session=abc.def; Max-Age=34560000; Path=/; HttpOnly; Secure; SameSite=Lax"
        );
    }

    #[test]
    fn cookie_finds_a_value_by_name() {
        let header = "theme=dark; session=abc.def;other=1; sessionx=no";
        assert_eq!(cookie(header, "session"), Some("abc.def"));
        assert_eq!(cookie(header, "other"), Some("1"));
        assert_eq!(cookie(header, "theme"), Some("dark"));
        assert_eq!(cookie(header, "missing"), None);
        assert_eq!(cookie("", "session"), None);
        assert_eq!(cookie("session", "session"), None);
    }
}
