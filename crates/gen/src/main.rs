//! Generates the daily puzzles ahead of time and emits SQL for D1
//! (docs/design.md, section 5.2).
//!
//! Usage: `daily-gen <OUTPUT>`
//!
//! For every tier in `tiers.toml` and every date from today through
//! [`DAYS_AHEAD`] days ahead, in the site's day, daily-gen generates a puzzle
//! and writes an `INSERT OR IGNORE INTO daily_puzzles` statement for it to
//! OUTPUT. A date and tier that already have a puzzle keep it, so running the
//! SQL again only fills the days that are missing.
//!
//! This runs in GitHub Actions on a public repository: never print puzzles,
//! seeds or solutions. They go only to OUTPUT, which nothing may print.

mod skyscrapers;
mod tiers;

use std::fs::OpenOptions;
use std::io::Write;
use std::process::ExitCode;
use std::time::{SystemTime, UNIX_EPOCH};

use daily_core::Date;
use rand::TryRngCore;
use rand::rngs::OsRng;

use crate::tiers::Tiers;

/// daily-gen keeps puzzles ready for today and this many days after it.
const DAYS_AHEAD: i64 = 7;

/// The workspace manifest, which pins the Skyscrapers engine by commit.
const WORKSPACE_MANIFEST: &str = include_str!("../../../Cargo.toml");

const USAGE: &str = "\
usage: daily-gen <OUTPUT>

Generates a puzzle for every daily tier, for today and the next 7 days, and
writes SQL that inserts the missing ones into daily_puzzles to OUTPUT.
OUTPUT holds unreleased puzzles: never print it, commit it or upload it.";

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let [output] = args.as_slice() else {
        eprintln!("{USAGE}");
        return ExitCode::from(2);
    };
    if output.starts_with('-') {
        eprintln!("{USAGE}");
        return ExitCode::from(2);
    }
    match run(output) {
        Ok(summary) => {
            eprintln!("daily-gen: {summary}");
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("daily-gen: {error}");
            ExitCode::FAILURE
        }
    }
}

/// Generates the puzzles and writes the SQL to `output`. Returns a summary
/// that names no puzzle, seed or solution.
fn run(output: &str) -> Result<String, String> {
    let tiers = Tiers::load()?;
    let generator_rev = skyscrapers_rev(WORKSPACE_MANIFEST)?;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| format!("the clock is before 1970: {e}"))?;
    let now = i64::try_from(now.as_millis()).map_err(|e| e.to_string())?;
    let today = Date::at(now);
    let last = today.add_days(DAYS_AHEAD);

    // Seeds and difficulties come from the operating system.
    let mut rng = OsRng.unwrap_err();
    let mut sql = String::new();
    let mut count = 0;
    for days in 0..=DAYS_AHEAD {
        let date = today.add_days(days);
        for (tier, settings) in &tiers.skyscrapers {
            let generated = skyscrapers::generate_puzzle(settings, &mut rng)
                .map_err(|e| format!("{date} skyscrapers.{tier}: {e}"))?;
            sql.push_str(&insert_statement(&Row {
                date,
                genre: "skyscrapers",
                tier,
                n: settings.n,
                difficulty: &generated.difficulty.to_string(),
                seed: generated.seed,
                puzzle: &generated.puzzle,
                solution: &generated.solution,
                generator_rev: &generator_rev,
                created_at: now,
            }));
            count += 1;
        }
    }

    write_private(output, &sql).map_err(|e| format!("{output}: {e}"))?;
    Ok(format!(
        "wrote {count} puzzles ({} tiers, {today} to {last}) to {output}",
        tiers.len()
    ))
}

/// One row of `daily_puzzles` (migrations/0002_daily_puzzles.sql).
struct Row<'a> {
    date: Date,
    genre: &'a str,
    tier: &'a str,
    n: usize,
    difficulty: &'a str,
    seed: u64,
    puzzle: &'a str,
    solution: &'a str,
    generator_rev: &'a str,
    created_at: i64,
}

/// The statement that inserts `row` unless its date, genre and tier already
/// have a puzzle. One line, ending with a newline.
fn insert_statement(row: &Row) -> String {
    format!(
        "INSERT OR IGNORE INTO daily_puzzles \
         (date, genre, tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at) \
         VALUES ({}, {}, {}, {}, {}, {}, {}, {}, {}, {});\n",
        sql_text(&row.date.to_string()),
        sql_text(row.genre),
        sql_text(row.tier),
        row.n,
        sql_text(row.difficulty),
        // A u64 seed doesn't fit SQLite's INTEGER, so it is stored as text.
        sql_text(&row.seed.to_string()),
        sql_text(row.puzzle),
        sql_text(row.solution),
        sql_text(row.generator_rev),
        row.created_at,
    )
}

/// `text` as an SQL string literal.
fn sql_text(text: &str) -> String {
    format!("'{}'", text.replace('\'', "''"))
}

/// Writes `contents` to `path`, readable only by its owner where the
/// platform allows it.
fn write_private(path: &str, contents: &str) -> std::io::Result<()> {
    let mut options = OpenOptions::new();
    options.write(true).create(true).truncate(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);
    let mut file = options.open(path)?;
    file.write_all(contents.as_bytes())?;
    file.sync_all()
}

/// The sugyan/skyscrapers commit that the workspace manifest pins.
fn skyscrapers_rev(manifest: &str) -> Result<String, String> {
    let manifest: toml::Table = toml::from_str(manifest).map_err(|e| format!("Cargo.toml: {e}"))?;
    let rev = manifest
        .get("workspace")
        .and_then(|workspace| workspace.get("dependencies"))
        .and_then(|dependencies| dependencies.get("skyscrapers-generator"))
        .and_then(|generator| generator.get("rev"))
        .and_then(|rev| rev.as_str())
        .ok_or("Cargo.toml: no rev for skyscrapers-generator")?;
    let is_commit = rev.len() == 40
        && rev
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b));
    if !is_commit {
        return Err(format!(
            "Cargo.toml: skyscrapers-generator's rev {rev:?} is not a full commit hash"
        ));
    }
    Ok(rev.to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn insert_statement_quotes_text() {
        let statement = insert_statement(&Row {
            date: Date::parse("2026-12-10").unwrap(),
            genre: "skyscrapers",
            tier: "beginner",
            n: 4,
            difficulty: "easy",
            seed: u64::MAX,
            puzzle: r#"{"a":"it's"}"#,
            solution: "{}",
            generator_rev: "0123456789abcdef0123456789abcdef01234567",
            created_at: 1_796_828_400_000,
        });
        assert_eq!(
            statement,
            "INSERT OR IGNORE INTO daily_puzzles \
             (date, genre, tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at) \
             VALUES ('2026-12-10', 'skyscrapers', 'beginner', 4, 'easy', '18446744073709551615', \
             '{\"a\":\"it''s\"}', '{}', '0123456789abcdef0123456789abcdef01234567', \
             1796828400000);\n"
        );
    }

    #[test]
    fn sql_text_doubles_single_quotes() {
        assert_eq!(sql_text(""), "''");
        assert_eq!(sql_text("a'b''c"), "'a''b''''c'");
        assert_eq!(sql_text(r#"{"x":[null,1]}"#), r#"'{"x":[null,1]}'"#);
    }

    #[test]
    fn reads_the_pinned_engine_commit() {
        let rev = skyscrapers_rev(WORKSPACE_MANIFEST).unwrap();
        assert_eq!(rev.len(), 40);
        // The engine's crates all come from the same commit.
        let manifest: toml::Table = toml::from_str(WORKSPACE_MANIFEST).unwrap();
        for name in [
            "skyscrapers-core",
            "skyscrapers-generator",
            "skyscrapers-solver",
        ] {
            assert_eq!(
                manifest["workspace"]["dependencies"][name]["rev"].as_str(),
                Some(rev.as_str()),
                "{name}"
            );
        }
    }

    #[test]
    fn rejects_a_rev_that_is_not_a_commit() {
        let manifest = |rev: &str| {
            format!(
                "[workspace.dependencies]\nskyscrapers-generator = {{ git = \"x\", rev = \"{rev}\" }}\n"
            )
        };
        assert!(skyscrapers_rev(&manifest("0123456789abcdef0123456789abcdef01234567")).is_ok());
        assert!(skyscrapers_rev(&manifest("main")).is_err());
        assert!(skyscrapers_rev(&manifest("0123456")).is_err());
        assert!(skyscrapers_rev(&manifest("0123456789ABCDEF0123456789ABCDEF01234567")).is_err());
        assert!(skyscrapers_rev("[workspace]\n").is_err());
    }
}
