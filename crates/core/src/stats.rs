//! How many people come and play, for the site's owner (docs/design.md,
//! section 6.8).
//!
//! The database puts the players who solved puzzles on the same days in one
//! [`Group`], with those days as the bits of one number. One pass over the
//! plays then answers every question here. The visitors, and those who started
//! a puzzle, come in the same way, as [`SameDays`].

use std::ops::Range;

use serde::{Deserialize, Serialize};

/// How many days the numbers cover, today included.
pub const DAYS: u32 = 30;

/// How many days a week has, for the numbers of the last one.
pub const WEEK: u32 = 7;

/// Players who solved a puzzle on the same days of the last [`DAYS`].
#[derive(Clone, Debug, Deserialize)]
pub struct Group {
    /// The days on which they did: bit 0 is the earliest day covered, and bit
    /// `DAYS - 1` is today.
    pub days: u32,
    /// 1 if they are new: nobody knew them before the days covered.
    pub is_new: u8,
    /// 1 if they have logged in.
    pub logged_in: u8,
    /// How many players there are in the group.
    pub players: u32,
    /// How many puzzles they solved on the days covered, all together.
    pub plays: u32,
    /// How many of these were in the last week.
    pub week_plays: u32,
    /// How many of these were today.
    pub today_plays: u32,
}

impl Group {
    /// Whether the group solved a puzzle on any of `days`.
    fn played(&self, days: Range<u32>) -> bool {
        on_any(self.days, days)
    }

    /// Whether the group's first puzzle ever was on one of `days`.
    fn started(&self, days: Range<u32>) -> bool {
        self.is_new == 1 && days.contains(&self.days.trailing_zeros())
    }
}

/// Whether `bits`, days as in [`Group::days`], has any of `days`.
fn on_any(bits: u32, days: Range<u32>) -> bool {
    days.into_iter().any(|day| bits & (1 << day) != 0)
}

/// How many people solved a puzzle on a day.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Day {
    pub players: u32,
    /// How many of them had never solved one before.
    pub new_players: u32,
}

/// How many people solved a puzzle in a span of days, each counted once.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Span {
    pub players: u32,
    /// How many of them had never solved one before.
    pub new_players: u32,
    /// How many puzzles they solved.
    pub plays: u32,
    /// How many people solved a puzzle in the span of the same length before
    /// it, if the days covered go back that far.
    pub before: Option<u32>,
}

/// The people who solved puzzles in the last [`DAYS`] days.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Players {
    /// Each of the days, the earliest first.
    pub days: Vec<Day>,
    pub today: Span,
    pub week: Span,
    pub month: Span,
    /// How many people of `month` have logged in.
    pub logged_in: u32,
    /// How many people solved a puzzle on one day only, on two days, and so
    /// on, up to all [`DAYS`].
    pub days_played: Vec<u32>,
}

impl Players {
    /// Counts the players of all `groups`.
    pub fn of(groups: &[Group]) -> Self {
        let count = |belongs: &dyn Fn(&Group) -> bool| -> u32 {
            groups
                .iter()
                .filter(|group| belongs(group))
                .map(|group| group.players)
                .sum()
        };
        let span = |length: u32, plays: u32| {
            let first = DAYS - length;
            Span {
                players: count(&|group| group.played(first..DAYS)),
                new_players: count(&|group| group.started(first..DAYS)),
                plays,
                before: first
                    .checked_sub(length)
                    .map(|start| count(&|group| group.played(start..first))),
            }
        };
        Self {
            days: (0..DAYS)
                .map(|day| Day {
                    players: count(&|group| group.played(day..day + 1)),
                    new_players: count(&|group| group.started(day..day + 1)),
                })
                .collect(),
            today: span(1, groups.iter().map(|group| group.today_plays).sum()),
            week: span(WEEK, groups.iter().map(|group| group.week_plays).sum()),
            month: span(DAYS, groups.iter().map(|group| group.plays).sum()),
            logged_in: count(&|group| group.logged_in == 1),
            days_played: (1..=DAYS)
                .map(|days| count(&|group| group.days.count_ones() == days))
                .collect(),
        }
    }
}

/// People who did something, such as opening the site, on the same days of the
/// last [`DAYS`].
#[derive(Clone, Debug, Deserialize)]
pub struct SameDays {
    /// The days on which they did, as in [`Group::days`].
    pub days: u32,
    /// How many people there are in the group.
    pub people: u32,
}

/// How many people did something in the last [`DAYS`] days, each counted once
/// in every number.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct People {
    /// On each of the days, the earliest first.
    pub days: Vec<u32>,
    pub week: u32,
    pub month: u32,
}

impl People {
    /// Counts the people of all `groups`.
    pub fn of(groups: &[SameDays]) -> Self {
        let count = |days: Range<u32>| -> u32 {
            groups
                .iter()
                .filter(|group| on_any(group.days, days.clone()))
                .map(|group| group.people)
                .sum()
        };
        Self {
            days: (0..DAYS).map(|day| count(day..day + 1)).collect(),
            week: count(DAYS - WEEK..DAYS),
            month: count(0..DAYS),
        }
    }
}

/// The longest name that a host can have.
const MAX_HOST_LEN: usize = 253;

/// The site that a visitor came from, by the name of its host. A leading `www.`
/// is dropped, since the site is the same without it. `None` if `host` isn't
/// a host's name, which a browser never sends.
pub fn site(host: &str) -> Option<&str> {
    let host = host.strip_prefix("www.").unwrap_or(host);
    let named = !host.is_empty()
        && host.len() <= MAX_HOST_LEN
        // The names of Android apps, which come as hosts too, have more letters.
        && host
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || b".-_".contains(&byte));
    named.then_some(host)
}

/// The median of values that come as pairs of a value and how often it
/// occurs, in ascending order: the smallest one that at least half of them
/// don't exceed. `None` without any.
pub fn median(values: &[(u32, u32)]) -> Option<u32> {
    let all: u32 = values.iter().map(|(_, times)| times).sum();
    let mut below = 0;
    values
        .iter()
        .find(|(_, times)| {
            below += times;
            below * 2 >= all
        })
        .map(|(value, _)| *value)
}

#[cfg(test)]
mod tests {
    use super::*;

    const TODAY: u32 = DAYS - 1;

    /// `players` who solved one puzzle on each of `days`, days ago.
    fn group(players: u32, days_ago: &[u32], is_new: bool, logged_in: bool) -> Group {
        let within = |length: u32| days_ago.iter().filter(|&&ago| ago < length).count() as u32;
        Group {
            days: days_ago.iter().map(|ago| 1 << (TODAY - ago)).sum(),
            is_new: is_new.into(),
            logged_in: logged_in.into(),
            players,
            plays: players * within(DAYS),
            week_plays: players * within(WEEK),
            today_plays: players * within(1),
        }
    }

    #[test]
    fn nobody_plays_an_empty_site() {
        let players = Players::of(&[]);
        assert_eq!(players.days.len(), DAYS as usize);
        assert_eq!(players.days_played, vec![0; DAYS as usize]);
        assert_eq!(players.today, players.week.clone());
        assert_eq!(players.month.players, 0);
        assert_eq!(players.month.before, None);
    }

    #[test]
    fn a_span_counts_each_player_once() {
        let players = Players::of(&[
            group(2, &[0, 1, 2, 7], false, true),
            group(3, &[0, 6], true, false),
            group(5, &[7, 13], true, false),
            group(7, &[14, 29], false, false),
        ]);
        assert_eq!(
            players.today,
            Span {
                players: 5,
                new_players: 0,
                plays: 5,
                before: Some(2)
            }
        );
        assert_eq!(
            players.week,
            Span {
                players: 5,
                new_players: 3,
                plays: 2 * 3 + 3 * 2,
                before: Some(7)
            }
        );
        assert_eq!(
            players.month,
            Span {
                players: 17,
                new_players: 8,
                plays: 2 * 4 + 3 * 2 + 5 * 2 + 7 * 2,
                before: None
            }
        );
        assert_eq!(players.logged_in, 2);
    }

    #[test]
    fn a_new_player_is_new_on_their_first_day_only() {
        let players = Players::of(&[group(4, &[0, 3], true, false), group(1, &[3], false, false)]);
        let day = |ago: u32| players.days[(TODAY - ago) as usize].clone();
        let counts = |players, new_players| Day {
            players,
            new_players,
        };
        assert_eq!(day(3), counts(5, 4));
        assert_eq!(day(0), counts(4, 0));
        assert_eq!(day(1), counts(0, 0));
    }

    #[test]
    fn players_are_counted_by_how_many_days_they_played() {
        let every_day: Vec<u32> = (0..DAYS).collect();
        let players = Players::of(&[
            group(6, &[2], true, false),
            group(3, &[9], false, false),
            group(2, &[0, 29], false, false),
            group(1, &every_day, false, true),
        ]);
        assert_eq!(players.days_played[0], 9);
        assert_eq!(players.days_played[1], 2);
        assert_eq!(players.days_played[TODAY as usize], 1);
        assert_eq!(players.days_played.iter().sum::<u32>(), 12);
    }

    #[test]
    fn people_are_counted_once_in_every_number() {
        let same_days = |people: u32, days_ago: &[u32]| SameDays {
            days: days_ago.iter().map(|ago| 1 << (TODAY - ago)).sum(),
            people,
        };
        let people = People::of(&[
            same_days(2, &[0, 1, 29]),
            same_days(3, &[6]),
            same_days(5, &[6, 7]),
            same_days(7, &[7]),
        ]);
        let mut days = vec![0; DAYS as usize];
        days[0] = 2;
        days[TODAY as usize - 7] = 12;
        days[TODAY as usize - 6] = 8;
        days[TODAY as usize - 1] = 2;
        days[TODAY as usize] = 2;
        assert_eq!(
            people,
            People {
                days,
                week: 10,
                month: 17
            }
        );
        assert_eq!(People::of(&[]).month, 0);
    }

    #[test]
    fn a_site_is_the_name_of_its_host() {
        for (host, expected) in [
            ("go.bsky.app", Some("go.bsky.app")),
            ("www.google.co.jp", Some("google.co.jp")),
            ("xn--p8jvb.example", Some("xn--p8jvb.example")),
            ("com.Slack_beta", Some("com.Slack_beta")),
            ("www.", None),
            ("", None),
            ("example.com/path?q=1", None),
            ("<b>example.com</b>", None),
            ("例え.example", None),
        ] {
            assert_eq!(site(host), expected, "{host}");
        }
        assert!(site(&"a".repeat(MAX_HOST_LEN)).is_some());
        assert!(site(&"a".repeat(MAX_HOST_LEN + 1)).is_none());
    }

    #[test]
    fn the_median_splits_the_values_in_half() {
        assert_eq!(median(&[]), None);
        assert_eq!(median(&[(8, 1)]), Some(8));
        assert_eq!(median(&[(1, 1), (2, 1)]), Some(1));
        assert_eq!(median(&[(1, 1), (2, 1), (9, 1)]), Some(2));
        assert_eq!(median(&[(1, 5), (2, 1), (9, 3)]), Some(1));
        assert_eq!(median(&[(1, 2), (2, 1), (9, 4)]), Some(9));
    }
}
