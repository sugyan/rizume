//! The archive of past days (docs/design.md, section 3.3): which dates each
//! of its pages covers.

use std::ops::RangeInclusive;

use crate::Date;

/// How many days a page of the archive covers.
pub const PAGE_DAYS: i64 = 14;

/// The dates that a page of the archive covers: the [`PAGE_DAYS`] days that
/// end with `to`, or with `today` without it. No page goes past `today`,
/// since the puzzles of later dates are secret.
pub fn page(to: Option<Date>, today: Date) -> RangeInclusive<Date> {
    let last = to.map_or(today, |to| to.min(today));
    last.add_days(1 - PAGE_DAYS)..=last
}

#[cfg(test)]
mod tests {
    use super::*;

    fn date(text: &str) -> Date {
        Date::parse(text).unwrap()
    }

    #[test]
    fn the_first_page_ends_today() {
        assert_eq!(
            page(None, date("2026-12-22")),
            date("2026-12-09")..=date("2026-12-22")
        );
    }

    #[test]
    fn other_pages_end_with_their_date() {
        let today = date("2027-02-01");
        assert_eq!(
            page(Some(date("2027-01-03")), today),
            date("2026-12-21")..=date("2027-01-03")
        );
        assert_eq!(
            page(Some(date("2027-01-31")), today),
            date("2027-01-18")..=date("2027-01-31")
        );
    }

    #[test]
    fn no_page_goes_past_today() {
        let today = date("2026-12-22");
        for to in ["2026-12-22", "2026-12-23", "2027-12-22", "9999-12-31"] {
            assert_eq!(page(Some(date(to)), today), page(None, today), "{to}");
        }
    }
}
