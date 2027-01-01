//! What logging in does (docs/design.md, sections 4.3 and 4.4): where the
//! browser goes afterwards, which user it is from then on, and what adding
//! another login to that user does.

/// The longest `returnTo` path that [`return_to`] keeps.
const MAX_RETURN_TO_LEN: usize = 1024;

/// Where login starts when the player gives no handle: Bluesky's entryway,
/// which asks for the account itself.
pub const ENTRYWAY: &str = "https://bsky.social";

/// What to start a login with, for what the player typed into the handle
/// field: their handle, or [`ENTRYWAY`] if they typed nothing.
///
/// Handles are case-insensitive and many people write them with an `@`
/// first, so the input is trimmed and lowercased, and the `@` dropped. A name
/// without a dot can't be a handle, so it is read as a bsky.social one:
/// `alice` becomes `alice.bsky.social`. A DID or an `https://` URL of a
/// server is passed on as it is, since atrium accepts both.
pub fn input(typed: Option<&str>) -> String {
    let typed = typed.unwrap_or_default().trim();
    if typed.starts_with("did:") || typed.starts_with("https://") {
        return typed.to_string();
    }
    let handle = typed.strip_prefix('@').unwrap_or(typed).to_lowercase();
    if handle.is_empty() {
        ENTRYWAY.to_string()
    } else if handle.contains('.') {
        handle
    } else {
        format!("{handle}.bsky.social")
    }
}

/// Where to send the browser after logging in or out: `path` if it is a path
/// on this site that a page can have, or else the top page.
///
/// Anything that a browser could read as another origin is refused, such as
/// `//example.com` or `/\example.com`, and so are the Worker's own paths,
/// which are no pages.
pub fn return_to(path: Option<&str>) -> &str {
    match path {
        Some(path)
            if path.len() <= MAX_RETURN_TO_LEN
                && path.starts_with('/')
                && !path.starts_with("//")
                && !path.contains('\\')
                && !path.chars().any(char::is_control)
                && !is_worker_path(path) =>
        {
            path
        }
        _ => "/",
    }
}

/// Whether `path` belongs to the Worker rather than to a page
/// (`run_worker_first` in wrangler.toml).
fn is_worker_path(path: &str) -> bool {
    ["/api", "/oauth"].iter().any(|prefix| {
        path.strip_prefix(prefix)
            .is_some_and(|rest| rest.is_empty() || rest.starts_with(['/', '?', '#']))
    })
}

/// What a login does to the user the browser is (section 4.4).
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Login {
    /// The identity already belongs to the browser's user. Nothing moves.
    Same,
    /// The identity is new and the browser's user has none yet: the identity
    /// joins that user, who keeps their id and everything they have played.
    Attach,
    /// The identity is new, but the browser's user already logged in with
    /// another identity: the identity gets a new user of its own, as if the
    /// player had logged out first.
    Fresh,
    /// The identity belongs to another user, for example because the player
    /// logged in on another device first: the browser becomes that user.
    /// `merge` is set when the browser's user never logged in, so what they
    /// played moves over to the identity's user (from Phase 3, when plays
    /// exist). A user who logged in keeps their own plays.
    Switch { to: String, merge: bool },
}

/// What a login does. `browser_user` is the user the session cookie names,
/// and `logged_in` whether that user has any identity yet. `owner` is the
/// user the identity belongs to, if it belongs to one.
pub fn login(browser_user: &str, logged_in: bool, owner: Option<&str>) -> Login {
    match owner {
        Some(owner) if owner == browser_user => Login::Same,
        Some(owner) => Login::Switch {
            to: owner.to_string(),
            merge: !logged_in,
        },
        None if logged_in => Login::Fresh,
        None => Login::Attach,
    }
}

/// What adding an identity to the browser's user does, which a player asks for
/// in the settings (section 4.4). Unlike logging in, it never changes which
/// user the browser is.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Link {
    /// The identity is the user's already. Nothing moves.
    Same,
    /// The identity is new: it joins the user.
    Attach,
    /// The identity belongs to another user, who keeps it.
    Taken,
    /// The user has another identity at the same provider, and can't have two.
    Full,
}

/// What adding an identity to `browser_user` does. `has_one` is whether that
/// user has an identity at the same provider yet. `owner` is the user the
/// identity belongs to, if it belongs to one.
pub fn link(browser_user: &str, has_one: bool, owner: Option<&str>) -> Link {
    match owner {
        Some(owner) if owner == browser_user => Link::Same,
        Some(_) => Link::Taken,
        None if has_one => Link::Full,
        None => Link::Attach,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn return_to_keeps_paths_on_this_site() {
        for path in [
            "/",
            "/skyscrapers",
            "/skyscrapers/2026-12-14/advanced",
            "/skyscrapers/free?n=7&seed=123&difficulty=hard",
            "/skyscrapers#top",
            "/apiary",
            "/oauthor",
            "/%2F%2Fexample.com",
        ] {
            assert_eq!(return_to(Some(path)), path, "{path}");
        }
    }

    #[test]
    fn return_to_refuses_everything_else() {
        for path in [
            "",
            "skyscrapers",
            "https://example.com/",
            "//example.com",
            "///example.com",
            "/\\example.com",
            "/skyscrapers\\..\\",
            "/\t/example.com",
            "/skyscrapers\n",
            "/api",
            "/api/me",
            "/oauth/login?returnTo=/",
            "/oauth?x",
            "/oauth#x",
        ] {
            assert_eq!(return_to(Some(path)), "/", "{path:?}");
        }
        assert_eq!(return_to(None), "/");
        let long = format!("/{}", "a".repeat(MAX_RETURN_TO_LEN));
        assert_eq!(return_to(Some(&long)), "/");
        let longest = &long[..MAX_RETURN_TO_LEN];
        assert_eq!(return_to(Some(longest)), longest);
    }

    #[test]
    fn input_reads_what_people_type() {
        for (typed, expected) in [
            (None, ENTRYWAY),
            (Some(""), ENTRYWAY),
            (Some("  "), ENTRYWAY),
            (Some("@"), ENTRYWAY),
            (Some("alice.bsky.social"), "alice.bsky.social"),
            (Some(" @Alice.Bsky.Social "), "alice.bsky.social"),
            (Some("alice"), "alice.bsky.social"),
            (Some("@alice"), "alice.bsky.social"),
            (Some("example.com"), "example.com"),
            (
                Some("did:plc:ewvi7nxzyoun6zhxrhs64oiz"),
                "did:plc:ewvi7nxzyoun6zhxrhs64oiz",
            ),
            (Some("https://bsky.social"), "https://bsky.social"),
        ] {
            assert_eq!(input(typed), expected, "{typed:?}");
        }
    }

    #[test]
    fn a_new_identity_joins_an_anonymous_user() {
        assert_eq!(login("anon", false, None), Login::Attach);
    }

    #[test]
    fn a_new_identity_gets_its_own_user_after_another_login() {
        assert_eq!(login("alice", true, None), Login::Fresh);
    }

    #[test]
    fn logging_in_again_changes_nothing() {
        assert_eq!(login("alice", true, Some("alice")), Login::Same);
    }

    #[test]
    fn a_known_identity_takes_its_user_back() {
        // A second device, never logged in before: its plays move over.
        assert_eq!(
            login("anon", false, Some("alice")),
            Login::Switch {
                to: "alice".to_string(),
                merge: true,
            }
        );
        // Another player's account on this device: theirs stay with them.
        assert_eq!(
            login("bob", true, Some("alice")),
            Login::Switch {
                to: "alice".to_string(),
                merge: false,
            }
        );
    }

    #[test]
    fn a_new_identity_can_be_added() {
        assert_eq!(link("alice", false, None), Link::Attach);
        assert_eq!(link("alice", true, None), Link::Full);
    }

    #[test]
    fn a_known_identity_stays_where_it_is() {
        for has_one in [false, true] {
            assert_eq!(link("alice", has_one, Some("bob")), Link::Taken);
        }
        assert_eq!(link("alice", true, Some("alice")), Link::Same);
    }
}
