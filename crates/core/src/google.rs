//! Google login (docs/design.md, section 4.6): what the ID token that Google
//! answers with has to say before the Worker believes it.
//!
//! The Worker gets the token from Google's own server over HTTPS, in answer to
//! a request that carries the client's secret. Google's documentation says that
//! its signature needs no check then, and OpenID Connect allows leaving it out,
//! so nothing here knows Google's keys. A token that arrives in any other way
//! must never be passed in.

use base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use serde::Deserialize;

/// Who issues Google's ID tokens. Its documentation allows both forms.
const ISSUERS: [&str; 2] = ["https://accounts.google.com", "accounts.google.com"];

/// Why an ID token is refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Refusal {
    /// It isn't a JWT with the claims that every ID token of a login has.
    Malformed,
    /// Someone other than Google issued it.
    Issuer,
    /// It was issued to another client.
    Audience,
    /// It has run out.
    Expired,
    /// It answers another login.
    Nonce,
}

/// The claims that are checked. Google sends more, such as `iat`.
#[derive(Deserialize)]
struct Claims {
    iss: String,
    aud: String,
    sub: String,
    /// When the token runs out, in seconds since the epoch.
    exp: i64,
    nonce: String,
}

/// The permanent id of the Google account that `id_token` names, if Google
/// issued the token to `client_id`, in answer to the login that sent `nonce`,
/// and it is valid at `now_ms`.
pub fn account(
    id_token: &str,
    client_id: &str,
    nonce: &str,
    now_ms: i64,
) -> Result<String, Refusal> {
    let claims = claims(id_token).ok_or(Refusal::Malformed)?;
    if !ISSUERS.contains(&claims.iss.as_str()) {
        return Err(Refusal::Issuer);
    }
    if claims.aud != client_id {
        return Err(Refusal::Audience);
    }
    if claims.exp <= now_ms / 1000 {
        return Err(Refusal::Expired);
    }
    if claims.nonce != nonce {
        return Err(Refusal::Nonce);
    }
    if claims.sub.is_empty() {
        return Err(Refusal::Malformed);
    }
    Ok(claims.sub)
}

/// The claims in a JWT: the JSON between its two dots, in base64url.
fn claims(jwt: &str) -> Option<Claims> {
    let mut parts = jwt.split('.');
    let (Some(_header), Some(payload), Some(_signature), None) =
        (parts.next(), parts.next(), parts.next(), parts.next())
    else {
        return None;
    };
    serde_json::from_slice(&URL_SAFE_NO_PAD.decode(payload).ok()?).ok()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    const CLIENT: &str = "1234567890-abc.apps.googleusercontent.com";
    const NONCE: &str = "0123456789abcdef0123456789abcdef";
    const ACCOUNT: &str = "110169484474386276334";
    /// 2026-12-31 00:00 UTC.
    const NOW: i64 = 1_798_675_200_000;

    fn token(claims: &Value) -> String {
        let part = |value: &Value| URL_SAFE_NO_PAD.encode(value.to_string());
        let header = json!({ "alg": "RS256", "kid": "1", "typ": "JWT" });
        format!("{}.{}.c2lnbmF0dXJl", part(&header), part(claims))
    }

    /// The claims of a token that Google issued a second ago, for an hour.
    fn valid() -> Value {
        json!({
            "iss": "https://accounts.google.com",
            "azp": CLIENT,
            "aud": CLIENT,
            "sub": ACCOUNT,
            "at_hash": "HK6E_P6Dh8Y93mRNtsDB1Q",
            "nonce": NONCE,
            "iat": NOW / 1000 - 1,
            "exp": NOW / 1000 + 3599,
        })
    }

    fn check(claims: &Value) -> Result<String, Refusal> {
        account(&token(claims), CLIENT, NONCE, NOW)
    }

    #[test]
    fn a_token_names_its_account() {
        assert_eq!(check(&valid()), Ok(ACCOUNT.to_string()));
        let mut claims = valid();
        claims["iss"] = json!("accounts.google.com");
        assert_eq!(check(&claims), Ok(ACCOUNT.to_string()));
    }

    #[test]
    fn a_token_for_anything_else_is_refused() {
        for (claim, value, refusal) in [
            ("iss", json!("https://example.com"), Refusal::Issuer),
            (
                "iss",
                json!("https://accounts.google.com.example.com"),
                Refusal::Issuer,
            ),
            (
                "aud",
                json!("other.apps.googleusercontent.com"),
                Refusal::Audience,
            ),
            ("exp", json!(NOW / 1000), Refusal::Expired),
            ("exp", json!(NOW / 1000 - 3600), Refusal::Expired),
            (
                "nonce",
                json!("fedcba9876543210fedcba9876543210"),
                Refusal::Nonce,
            ),
            ("nonce", json!(""), Refusal::Nonce),
            ("sub", json!(""), Refusal::Malformed),
        ] {
            let mut claims = valid();
            claims[claim] = value;
            assert_eq!(check(&claims), Err(refusal), "{claims}");
        }
    }

    #[test]
    fn a_token_without_a_claim_is_refused() {
        for claim in ["iss", "aud", "sub", "exp", "nonce"] {
            let mut claims = valid();
            claims.as_object_mut().unwrap().remove(claim);
            assert_eq!(check(&claims), Err(Refusal::Malformed), "{claim}");
        }
    }

    #[test]
    fn a_token_that_is_no_jwt_is_refused() {
        let valid = token(&valid());
        let unsigned = valid.rsplit_once('.').unwrap().0;
        for text in ["", "a.b", "a.b.c", unsigned, &format!("{valid}.more")] {
            assert_eq!(
                account(text, CLIENT, NONCE, NOW),
                Err(Refusal::Malformed),
                "{text:?}"
            );
        }
    }
}
