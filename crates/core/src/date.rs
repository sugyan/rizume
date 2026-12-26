//! The site's day (docs/design.md, section 5.3): which date it is, and when
//! each date begins and ends.
//!
//! The site's day is the UTC day: each date starts at midnight UTC (09:00 in
//! Japan) and is exactly 24 hours long. [`Date::at`] and [`Date::starts_at`]
//! are the only code that knows where the boundary falls.
//!
//! A date is written `YYYY-MM-DD`. Daily puzzles are keyed by it, and the API
//! names days with it.

use std::fmt;

/// Milliseconds in one day.
const DAY_MS: i64 = 24 * 60 * 60 * 1000;

/// A date in the site's day, such as the date of a daily puzzle.
///
/// `Display` writes it as `YYYY-MM-DD` and [`Date::parse`] reads that form
/// back. Years outside 0000 to 9999 are not supported.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Date {
    /// Days since 1970-01-01.
    days: i64,
}

impl Date {
    /// The site's date at `now_ms`, in UTC epoch milliseconds.
    pub fn at(now_ms: i64) -> Self {
        Self {
            days: now_ms.div_euclid(DAY_MS),
        }
    }

    /// The date `year`-`month`-`day`, or `None` if there is no such date.
    pub fn from_ymd(year: i64, month: u32, day: u32) -> Option<Self> {
        if !(0..=9999).contains(&year)
            || !(1..=12).contains(&month)
            || day < 1
            || day > days_in_month(year, month)
        {
            return None;
        }
        Some(Self {
            days: days_from_civil(year, month, day),
        })
    }

    /// Reads a date written `YYYY-MM-DD`, with exactly four digits for the
    /// year and two each for the month and the day. Returns `None` for any
    /// other text, and for dates that don't exist, such as `2026-02-29`.
    pub fn parse(text: &str) -> Option<Self> {
        let bytes = text.as_bytes();
        if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
            return None;
        }
        let number = |range: std::ops::Range<usize>| -> Option<u32> {
            let digits = &bytes[range];
            if !digits.iter().all(u8::is_ascii_digit) {
                return None;
            }
            Some(
                digits
                    .iter()
                    .fold(0, |acc, digit| acc * 10 + u32::from(digit - b'0')),
            )
        };
        Self::from_ymd(i64::from(number(0..4)?), number(5..7)?, number(8..10)?)
    }

    /// The year, month and day.
    pub fn ymd(self) -> (i64, u32, u32) {
        civil_from_days(self.days)
    }

    /// The date `days` days after this one, or before it if `days` is
    /// negative.
    pub fn add_days(self, days: i64) -> Self {
        Self {
            days: self.days + days,
        }
    }

    /// Days since 1970-01-01, negative for a date before it.
    pub fn days_since_epoch(self) -> i64 {
        self.days
    }

    /// When this date begins, in UTC epoch milliseconds.
    pub fn starts_at(self) -> i64 {
        self.days * DAY_MS
    }

    /// When this date ends and the next one begins, in UTC epoch milliseconds.
    pub fn ends_at(self) -> i64 {
        self.add_days(1).starts_at()
    }
}

impl fmt::Display for Date {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let (year, month, day) = self.ymd();
        write!(f, "{year:04}-{month:02}-{day:02}")
    }
}

fn is_leap_year(year: i64) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

fn days_in_month(year: i64, month: u32) -> u32 {
    match month {
        2 if is_leap_year(year) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

// The two conversions below are Howard Hinnant's `days_from_civil` and
// `civil_from_days` (https://howardhinnant.github.io/date_algorithms.html).
// They count from 1970-01-01 in the proleptic Gregorian calendar, with years
// that start in March so that the leap day comes last.

/// Days since 1970-01-01 of a valid date.
fn days_from_civil(year: i64, month: u32, day: u32) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = year.div_euclid(400);
    let year_of_era = year.rem_euclid(400);
    let month_from_march = i64::from((month + 9) % 12);
    let day_of_year = (153 * month_from_march + 2) / 5 + i64::from(day) - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;
    era * 146_097 + day_of_era - 719_468
}

/// The year, month and day that are `days` days after 1970-01-01.
fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let days = days + 719_468;
    let era = days.div_euclid(146_097);
    let day_of_era = days.rem_euclid(146_097);
    let year_of_era =
        (day_of_era - day_of_era / 1460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_from_march = (5 * day_of_year + 2) / 153;
    // Both fit in u32: the day is 1 to 31 and the month 1 to 12.
    let day = (day_of_year - (153 * month_from_march + 2) / 5 + 1) as u32;
    let month = if month_from_march < 10 {
        month_from_march + 3
    } else {
        month_from_march - 9
    } as u32;
    let year = year_of_era + era * 400 + i64::from(month <= 2);
    (year, month, day)
}

#[cfg(test)]
mod tests {
    use super::*;

    const HOUR_MS: i64 = 60 * 60 * 1000;

    fn date(text: &str) -> Date {
        Date::parse(text).unwrap_or_else(|| panic!("{text} is not a date"))
    }

    #[test]
    fn the_epoch_is_day_zero() {
        assert_eq!(date("1970-01-01").days_since_epoch(), 0);
        assert_eq!(date("1970-01-02").days_since_epoch(), 1);
        assert_eq!(date("1969-12-31").days_since_epoch(), -1);
        assert_eq!(date("2026-12-10").days_since_epoch(), 20_797);
        assert_eq!(date("0001-01-01").days_since_epoch(), -719_162);
        assert_eq!(date("9999-12-31").days_since_epoch(), 2_932_896);
    }

    #[test]
    fn every_day_round_trips() {
        // Covers the leap year rules: 1900 and 2100 aren't leap years, 2000 is.
        let first = date("1899-01-01");
        let last = date("2101-12-31");
        let mut expected = (1899, 1, 1);
        for days in first.days..=last.days {
            let d = Date { days };
            assert_eq!(d.ymd(), expected, "day {days}");
            assert_eq!(Date::parse(&d.to_string()), Some(d));
            expected = next_ymd(expected);
        }
        assert_eq!(expected, (2102, 1, 1));
    }

    /// The day after `(year, month, day)`, counted the slow way.
    fn next_ymd((year, month, day): (i64, u32, u32)) -> (i64, u32, u32) {
        if day < days_in_month(year, month) {
            (year, month, day + 1)
        } else if month < 12 {
            (year, month + 1, 1)
        } else {
            (year + 1, 1, 1)
        }
    }

    #[test]
    fn leap_days() {
        assert!(Date::parse("2024-02-29").is_some());
        assert!(Date::parse("2000-02-29").is_some());
        assert!(Date::parse("2026-02-29").is_none());
        assert!(Date::parse("1900-02-29").is_none());
        assert!(Date::parse("2100-02-29").is_none());
    }

    #[test]
    fn displays_with_zero_padding() {
        assert_eq!(date("2026-01-05").to_string(), "2026-01-05");
        assert_eq!(Date::from_ymd(7, 3, 9).unwrap().to_string(), "0007-03-09");
    }

    #[test]
    fn parse_rejects_other_forms() {
        for text in [
            "",
            "2026-1-05",
            "2026-01-5",
            "20260105",
            "2026/01/05",
            "2026-01-05 ",
            " 2026-01-05",
            "+026-01-05",
            "2026-+1-05",
            "2026-01-+5",
            "２０２６-01-05",
            "2026-13-01",
            "2026-00-10",
            "2026-01-00",
            "2026-01-32",
            "2026-04-31",
            "2026-01-05T00:00:00Z",
        ] {
            assert_eq!(Date::parse(text), None, "{text:?}");
        }
    }

    #[test]
    fn from_ymd_rejects_out_of_range() {
        assert_eq!(Date::from_ymd(-1, 1, 1), None);
        assert_eq!(Date::from_ymd(10_000, 1, 1), None);
        assert_eq!(Date::from_ymd(2026, 0, 1), None);
        assert_eq!(Date::from_ymd(2026, 2, 29), None);
    }

    #[test]
    fn add_days_crosses_months_and_years() {
        assert_eq!(date("2026-12-31").add_days(1), date("2027-01-01"));
        assert_eq!(date("2027-01-01").add_days(-1), date("2026-12-31"));
        assert_eq!(date("2028-02-28").add_days(1), date("2028-02-29"));
        assert_eq!(date("2026-12-09").add_days(7), date("2026-12-16"));
        assert_eq!(date("2026-12-09").add_days(0), date("2026-12-09"));
    }

    #[test]
    fn dates_order_chronologically() {
        assert!(date("2026-12-09") < date("2026-12-10"));
        assert!(date("2026-12-31") < date("2027-01-01"));
    }

    #[test]
    fn the_site_day_starts_at_midnight_utc() {
        // 2026-12-10 00:00 UTC, 09:00 in Japan.
        let start = 1_796_860_800_000;
        assert_eq!(date("2026-12-10").starts_at(), start);
        assert_eq!(date("2026-12-09").ends_at(), start);
        assert_eq!(Date::at(start - 1), date("2026-12-09"));
        assert_eq!(Date::at(start), date("2026-12-10"));
        assert_eq!(Date::at(start + 24 * HOUR_MS - 1), date("2026-12-10"));
        assert_eq!(Date::at(start + 24 * HOUR_MS), date("2026-12-11"));
    }

    #[test]
    fn every_day_is_24_hours_long() {
        for text in ["2026-03-29", "2026-10-25", "2026-12-31", "2028-02-29"] {
            let d = date(text);
            assert_eq!(d.ends_at() - d.starts_at(), DAY_MS);
            assert_eq!(Date::at(d.starts_at()), d);
            assert_eq!(Date::at(d.ends_at() - 1), d);
        }
    }

    #[test]
    fn times_before_the_epoch() {
        assert_eq!(Date::at(0), date("1970-01-01"));
        assert_eq!(Date::at(-1), date("1969-12-31"));
        assert_eq!(Date::at(-DAY_MS), date("1969-12-31"));
        assert_eq!(Date::at(-DAY_MS - 1), date("1969-12-30"));
        assert_eq!(date("1969-12-31").starts_at(), -DAY_MS);
    }
}
