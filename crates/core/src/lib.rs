//! Pure logic shared by the Worker and daily-gen: session cookies, ids, what
//! logging in does, and the site's day boundary. Play validation and streaks
//! join them in later phases.
//!
//! Nothing here reads the clock or a random source. Callers pass in the
//! current time (epoch milliseconds) and random bytes, so the whole crate can
//! be tested natively.

mod date;
mod id;
pub mod login;
pub mod session;

pub use date::Date;
pub use id::{is_id, new_id};
