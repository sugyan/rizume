//! Generates the daily puzzles ahead of time and emits SQL for D1
//! (docs/design.md, section 5.2). It also checks the puzzles of free play
//! (3.4).
//!
//! Usage: `daily-gen <OUTPUT>`
//!
//! For every tier in `tiers.toml` and every date from today through
//! [`DAYS_AHEAD`] days ahead, in the site's day, daily-gen generates a puzzle
//! and writes an `INSERT OR IGNORE INTO daily_puzzles` statement for it to
//! OUTPUT. A date and tier that already have a puzzle keep it, so running the
//! SQL again only fills the days that are missing.
//!
//! Usage: `daily-gen --free-query` and `daily-gen --free-check <INPUT> <OUTPUT>`
//!
//! The first prints the query for the puzzles of free play that are due for a
//! check. The second reads wrangler's answer to it from INPUT, and writes the
//! `UPDATE free_puzzles` statements with the outcome to OUTPUT.
//! scripts/check-free-puzzles.sh runs both.
//!
//! This runs in GitHub Actions on a public repository: never print puzzles,
//! seeds or solutions. They go only to OUTPUT, which nothing may print.

mod free;
mod guchopa;
mod skyscrapers;
mod tiers;
mod zebra_loop;

use std::fs::OpenOptions;
use std::io::Write;
use std::process::ExitCode;
use std::time::{SystemTime, UNIX_EPOCH};

use daily_core::Date;
use guchopa_core::Hands;
use rand::TryRngCore;
use rand::rngs::OsRng;

use crate::tiers::Tiers;

/// daily-gen keeps puzzles ready for today and this many days after it.
const DAYS_AHEAD: i64 = 7;

/// The workspace manifest, which pins each genre's engine by commit.
const WORKSPACE_MANIFEST: &str = include_str!("../../../Cargo.toml");

const USAGE: &str = "\
usage: daily-gen <OUTPUT>
       daily-gen --free-query
       daily-gen --free-check <INPUT> <OUTPUT>

Generates a puzzle for every daily tier, for today and the next 7 days, and
writes SQL that inserts the missing ones into daily_puzzles to OUTPUT.
OUTPUT holds unreleased puzzles: never print it, commit it or upload it.

With --free-query, prints the query for the puzzles of free play that are due for
a check. With --free-check, checks those in INPUT, wrangler's JSON answer to that
query, and writes SQL that stores the outcome to OUTPUT.";

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let args: Vec<&str> = args.iter().map(String::as_str).collect();
    let result = match args.as_slice() {
        ["--free-query"] => Engines::pinned().map(|engines| {
            println!("{}", free::query(&engines));
            "printed the query for the puzzles to check".into()
        }),
        ["--free-check", input, output] if !output.starts_with('-') => check_free(input, output),
        [output] if !output.starts_with('-') => run(output),
        _ => {
            eprintln!("{USAGE}");
            return ExitCode::from(2);
        }
    };
    match result {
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
    let engines = Engines::pinned()?;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| format!("the clock is before 1970: {e}"))?;
    let now = i64::try_from(now.as_millis()).map_err(|e| e.to_string())?;
    let today = Date::at(now);
    let last = today.add_days(DAYS_AHEAD);

    // Seeds and difficulties come from the operating system.
    let mut rng = OsRng.unwrap_err();
    let mut rows = Vec::new();
    for days in 0..=DAYS_AHEAD {
        let date = today.add_days(days);
        for (tier, settings) in &tiers.skyscrapers {
            let settings = settings.on(date);
            rows.push(Row {
                date,
                genre: "skyscrapers",
                tier,
                n: settings.n,
                generated: skyscrapers::generate_puzzle(&settings, &mut rng)
                    .map_err(|e| format!("{date} skyscrapers.{tier}: {e}"))?,
                generator_rev: &engines.skyscrapers,
                created_at: now,
            });
        }
        for (genre, hands, tiers) in [
            ("guchopa-2", Hands::Two, &tiers.guchopa_2),
            ("guchopa-3", Hands::Three, &tiers.guchopa_3),
        ] {
            for (tier, settings) in tiers {
                let settings = settings.on(date);
                rows.push(Row {
                    date,
                    genre,
                    tier,
                    n: settings.n,
                    generated: guchopa::generate_puzzle(hands, &settings, &mut rng)
                        .map_err(|e| format!("{date} {genre}.{tier}: {e}"))?,
                    generator_rev: &engines.guchopa,
                    created_at: now,
                });
            }
        }
        for (tier, settings) in &tiers.zebra_loop {
            let settings = settings.on(date);
            rows.push(Row {
                date,
                genre: "zebra-loop",
                tier,
                n: settings.n,
                generated: zebra_loop::generate_puzzle(&settings, &mut rng)
                    .map_err(|e| format!("{date} zebra-loop.{tier}: {e}"))?,
                generator_rev: &engines.zebra_loop,
                created_at: now,
            });
        }
    }

    let sql: String = rows.iter().map(insert_statement).collect();
    write_private(output, &sql).map_err(|e| format!("{output}: {e}"))?;
    Ok(format!(
        "wrote {} puzzles ({} tiers, {today} to {last}) to {output}",
        rows.len(),
        tiers.len()
    ))
}

/// Checks the puzzles of free play in `input` and writes the SQL to `output`.
/// Returns a summary that names no puzzle.
fn check_free(input: &str, output: &str) -> Result<String, String> {
    let answers = std::fs::read_to_string(input).map_err(|e| format!("{input}: {e}"))?;
    let (sql, summary) =
        free::check(&answers, &Engines::pinned()?).map_err(|e| format!("{input}: {e}"))?;
    write_private(output, &sql).map_err(|e| format!("{output}: {e}"))?;
    Ok(summary)
}

/// The commits of the genres' engines.
struct Engines {
    skyscrapers: String,
    guchopa: String,
    zebra_loop: String,
}

impl Engines {
    /// The ones that the workspace manifest pins.
    fn pinned() -> Result<Self, String> {
        let rev = |generator| engine_rev(WORKSPACE_MANIFEST, generator);
        Ok(Self {
            skyscrapers: rev("skyscrapers-generator")?,
            guchopa: rev("guchopa-generator")?,
            zebra_loop: rev("zebra-loop-generator")?,
        })
    }

    /// Each genre with the commit of its engine.
    fn by_genre(&self) -> [(&'static str, &str); 4] {
        [
            ("skyscrapers", &self.skyscrapers),
            ("guchopa-2", &self.guchopa),
            ("guchopa-3", &self.guchopa),
            ("zebra-loop", &self.zebra_loop),
        ]
    }
}

/// A generated puzzle, in the form `daily_puzzles` stores it.
struct Generated {
    /// The solver's rating, one of the tier's difficulties.
    difficulty: String,
    /// With the size and the difficulty, reproduces the puzzle in the
    /// browser's generator of the same engine version.
    seed: u64,
    /// JSON of the engine's puzzle and of its solution, as the browser's
    /// generator returns them.
    puzzle: String,
    solution: String,
}

/// One row of `daily_puzzles` (migrations/0002_daily_puzzles.sql).
struct Row<'a> {
    date: Date,
    genre: &'a str,
    tier: &'a str,
    n: u8,
    generated: Generated,
    generator_rev: &'a str,
    created_at: i64,
}

/// The statement that inserts `row` unless its date, genre and tier already
/// have a puzzle. One line, ending with a newline.
fn insert_statement(row: &Row) -> String {
    let generated = &row.generated;
    format!(
        "INSERT OR IGNORE INTO daily_puzzles \
         (date, genre, tier, n, difficulty, seed, puzzle, solution, generator_rev, created_at) \
         VALUES ({}, {}, {}, {}, {}, {}, {}, {}, {}, {});\n",
        sql_text(&row.date.to_string()),
        sql_text(row.genre),
        sql_text(row.tier),
        row.n,
        sql_text(&generated.difficulty),
        // A u64 seed doesn't fit SQLite's INTEGER, so it is stored as text.
        sql_text(&generated.seed.to_string()),
        sql_text(&generated.puzzle),
        sql_text(&generated.solution),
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

/// The commit of an engine's repository that the workspace manifest pins for
/// `generator`, the engine's generator crate.
fn engine_rev(manifest: &str, generator: &str) -> Result<String, String> {
    let manifest: toml::Table = toml::from_str(manifest).map_err(|e| format!("Cargo.toml: {e}"))?;
    let rev = manifest
        .get("workspace")
        .and_then(|workspace| workspace.get("dependencies"))
        .and_then(|dependencies| dependencies.get(generator))
        .and_then(|dependency| dependency.get("rev"))
        .and_then(|rev| rev.as_str())
        .ok_or_else(|| format!("Cargo.toml: no rev for {generator}"))?;
    let is_commit = rev.len() == 40
        && rev
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b));
    if !is_commit {
        return Err(format!(
            "Cargo.toml: {generator}'s rev {rev:?} is not a full commit hash"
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
            generated: Generated {
                difficulty: "easy".into(),
                seed: u64::MAX,
                puzzle: r#"{"a":"it's"}"#.into(),
                solution: "{}".into(),
            },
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
    fn reads_the_pinned_engine_commits() {
        let manifest: toml::Table = toml::from_str(WORKSPACE_MANIFEST).unwrap();
        for engine in ["skyscrapers", "guchopa", "zebra-loop"] {
            let rev = engine_rev(WORKSPACE_MANIFEST, &format!("{engine}-generator")).unwrap();
            assert_eq!(rev.len(), 40);
            // The engine's crates all come from the same commit.
            for name in ["core", "generator", "solver"].map(|part| format!("{engine}-{part}")) {
                assert_eq!(
                    manifest["workspace"]["dependencies"][&name]["rev"].as_str(),
                    Some(rev.as_str()),
                    "{name}"
                );
            }
        }
    }

    #[test]
    fn rejects_a_rev_that_is_not_a_commit() {
        let read = |rev: &str| {
            let manifest = format!(
                "[workspace.dependencies]\nx-generator = {{ git = \"x\", rev = \"{rev}\" }}\n"
            );
            engine_rev(&manifest, "x-generator")
        };
        assert!(read("0123456789abcdef0123456789abcdef01234567").is_ok());
        assert!(read("main").is_err());
        assert!(read("0123456").is_err());
        assert!(read("0123456789ABCDEF0123456789ABCDEF01234567").is_err());
        assert!(engine_rev("[workspace]\n", "x-generator").is_err());
    }
}
