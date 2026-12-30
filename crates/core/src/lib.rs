//! Pure logic shared by the Worker and daily-gen: session cookies, ids, what
//! logging in does, Google's ID tokens, the site's day boundary, the archive's
//! pages, the checks and streaks of plays, and how many people play.
//!
//! Nothing here reads the clock or a random source. Callers pass in the
//! current time (epoch milliseconds) and random bytes, so the whole crate can
//! be tested natively.

pub mod archive;
mod date;
pub mod google;
mod id;
pub mod login;
pub mod play;
pub mod session;
pub mod stats;

pub use date::Date;
pub use id::{is_id, new_id};
