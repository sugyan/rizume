# AGENTS.md — Rizume

Instructions for coding agents (Claude Code, Codex, and others) working in this
repository. Claude Code v2.1.277 or later reads this file directly, so there is
no `CLAUDE.md`. Don't add a `CLAUDE.md` or `CLAUDE.local.md`: either one makes
Claude Code stop reading this file. For personal instructions in
`CLAUDE.local.md`, set Project instructions to `claude-md-and-agents-md` in
`/config`.

## Project

Rizume is a daily logic puzzle site where players compare times and watch
each other's solves. The name is the Japanese 理詰め, "by pure logic". The genres
are [Skyscrapers](https://www.nikoli.co.jp/en/puzzles/skyscrapers/),
[Zebra Loop](https://github.com/sugyan/zebra-loop) and the two games of
[guchopa](https://github.com/sugyan/guchopa), `guchopa-2` and `guchopa-3`; more
may follow (docs/design.md, section 2). The site lives at `https://rizume.app`,
and the Worker is `rizume`. Names that players never see are brand-neutral and
don't follow the site's name: the D1 database and the root npm package are
`daily-puzzles`, and the session cookie is `session`. Don't rename any of these;
for the Worker, "Origin and OAuth client id" below says why.

- Three puzzles of each genre every day: beginner (Easy–Medium for
  Skyscrapers, only Easy for the others), intermediate (Hard, but Medium for
  `guchopa-3`) and advanced (Expert), on 4×4, 5×5 and 6×6 boards for
  Skyscrapers, 6×6, 8×8 and 8×8 for Zebra Loop, whose advanced board is 9×9
  every fourth day, 6×6, 6×6 and 8×8 for `guchopa-2`, and always 9×9 for
  `guchopa-3`. Everyone gets the same puzzle for a given date, genre and tier.
- Free play for 7×7 and 8×8 Skyscrapers, for Zebra Loop and for both games of
  guchopa. Each puzzle that somebody solves there is stored, with everyone's
  times, and other players get it too (docs/design.md, 3.4).
- Players can see other people's times and replay how they solved a puzzle.
- Anti-cheat is deliberately minimal. Getting more people to play every day
  matters more than a perfectly fair leaderboard.
- The site is in English and Japanese, and a URL never names a language
  (docs/design.md, 3.5). Every translation is in `web/src/i18n/`, the
  players' texts included, never with a player. Japanese text uses the terms in
  `docs/glossary-ja.md`.
- A genre's engine (generator, logic solver) comes from its own repository:
  [sugyan/skyscrapers](https://github.com/sugyan/skyscrapers),
  [sugyan/guchopa](https://github.com/sugyan/guchopa) and
  [sugyan/zebra-loop](https://github.com/sugyan/zebra-loop). Its React player
  belongs here, in `web/players/` (docs/design.md, 3.2).
- Players log in with Bluesky through
  [atrium-oauth](https://github.com/atrium-rs/atrium). Using atrium here is
  intentional dogfooding.

**Read [`docs/design.md`](docs/design.md) before you change the architecture,
the HTTP API, the database schema, or anything the design doc marks as
Decided.** If a PR changes any of these, update the design doc in the same PR.

Keep the design doc short enough to read whole:

- It records decisions, rules and the reasons for them. Once something is
  built, the code, the migrations and their tests are the reference for its
  details: point to them rather than copying SQL, field lists or code.
- Say what holds now. When something changes, rewrite the text rather than
  adding "until then" notes; `git log` and the PR keep the old text.
- When something ships, mark its section built in the heading and drop what
  mattered only while it was planned. Remove an open question once it is
  answered.
- An alternative considered gets a line or two in section 14: what it was and
  why not.

## Stack

- **Backend:** one Cloudflare Worker written in Rust
  ([workers-rs](https://github.com/cloudflare/workers-rs)), compiled to
  `wasm32-unknown-unknown`.
- **Storage:** Cloudflare D1 (SQLite). No Workers KV for per-user data.
- **Frontend:** Vite + React + TypeScript + Tailwind v4, served as the Worker's
  static assets.
- **Daily puzzles:** generated ahead of time by a native Rust CLI in GitHub
  Actions and inserted into D1. The Worker never generates or solves puzzles.
- **Plan:** Workers Free. Keep it that way unless the design doc says otherwise.

## Repository layout

If the tree and this section disagree, fix this section in the same PR.

```
.
├── AGENTS.md            This file
├── README.md            Project overview for visitors
├── LICENSE              MIT
├── LICENSES/            Other licenses that parts of this repository are under
├── docs/design.md       Design document
├── docs/engine-spec.md  What every genre's engine has to offer
├── docs/glossary-ja.md  Japanese terms for the UI
├── Cargo.toml           Workspace; default-members leaves out crates/server
├── crates/
│   ├── core/            daily-core: pure logic (sessions, login rules, dates,
│   │                    validation, ranks, streaks). Builds for native and
│   │                    wasm32
│   ├── server/          daily-server: the Worker (routing, D1, OAuth). wasm32 only
│   └── gen/             daily-gen: native CLI that generates daily puzzles,
│                        checks those of free play and emits SQL for D1.
│                        tiers.toml lists the tiers
├── web/                 Frontend (Vite + React). web/vendor/ holds the
│   │                    engines' wasm that scripts/ builds (gitignored)
│   ├── src/             The site
│   ├── link-cards/      What a link to a page shows where it is posted. Draws
│   │                    the pictures in public/cards/
│   └── players/         The genres' React players, which other pages can
│                        install as a package. README.md says what each keeps to
├── migrations/          D1 migrations (`wrangler d1 migrations`)
├── scripts/             build-engine-wasm.sh: builds each genre's engine wasm
│                        from its pinned commit. sample-data.sql: past days,
│                        made-up players and puzzles of free play, to try the
│                        site with. check-free-puzzles.sh: has daily-gen rate
│                        the new puzzles of free play
├── package.json         Pins wrangler for the repo root
├── wrangler.toml        Worker config: assets, D1 binding, vars, previews
└── .github/workflows/   ci, browser-tests, preview, deploy, daily-gen, players
```

`wrangler.toml` sits at the repository root. Its build command is
`worker-build --profile worker crates/server`, which writes the bundle to
`crates/server/build/`. The `worker` profile in `Cargo.toml` is the release
profile with link-time optimization, which makes the Worker about 12%
smaller.

## Commands

Keep these in sync with CI.

Rust, native members (daily-core and daily-gen):

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

The Worker crate targets wasm32 only, so the default members leave it out.
Check it on its own target:

```bash
rustup target add wasm32-unknown-unknown   # once
cargo clippy -p daily-server --target wasm32-unknown-unknown -- -D warnings
```

Frontend, in `web/`. `web/package.json` installs the engines' WebAssembly from
`web/vendor/`, so run `scripts/build-engine-wasm.sh` (needs `wasm-pack`)
before `npm ci`:

```bash
npm ci
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run build:players
```

The players of guchopa and Zebra Loop have tests in a browser as well. They take
minutes, so CI runs them only for a pull request that changes one of these
players, an engine or an npm package:

```bash
npx playwright install chromium   # once
npm run test:guchopa
npm run test:zebra-loop
```

The pictures of the link cards (docs/design.md, 3.3) are drawn in a browser too.
Draw them again after a change to a tier's size, or to the look of a board, and
look at them before you commit them:

```bash
npm run link-cards
```

Local development:

```bash
npm ci                                    # wrangler, at the repo root
scripts/build-engine-wasm.sh              # generator wasm for web/ (needs wasm-pack)
npm --prefix web ci
npx wrangler d1 migrations apply DB --local
cargo run -p daily-gen -- /tmp/daily-puzzles.sql    # puzzles for today and the next 7 days
npx wrangler d1 execute DB --local --file /tmp/daily-puzzles.sql
npx wrangler d1 execute DB --local --file scripts/sample-data.sql    # optional: past days, made-up players, free play
npm --prefix web run build                # or `npm --prefix web run dev`, which proxies /api and /oauth
npx wrangler dev                          # Worker + web/dist + local D1 on http://127.0.0.1:8787
```

Running daily-gen and the inserts again later fills the days that have come
into range and leaves stored puzzles alone.

Secrets for `wrangler dev` go in `.dev.vars`, which is gitignored. The design
doc's Configuration section lists them. For local login, Bluesky accepts only
a public loopback client, which needs no key:

```bash
# .dev.vars
PUBLIC_URL=http://127.0.0.1:8787
OAUTH_CLIENT_MODE=loopback
SESSION_SECRET=any-random-string-for-local-use
```

`ADMIN_DIDS=` with your DID opens `/admin` there.

Log in on `http://127.0.0.1:8787`, from the build in `web/dist`, not on the
Vite dev server. The callback comes back to `PUBLIC_URL`, and only a browser
with the cookie of the origin that started the login can finish it.

Previews: `.github/workflows/preview.yml` deploys every pull request that
changes more than documentation to
`https://pr-<number>-rizume.sugyan.workers.dev`, about 5 minutes after each
push, and links it in a comment. A preview has its own database, filled by
daily-gen and `scripts/sample-data.sql`, and its own login secrets, so Bluesky
login works there and nothing in it reaches the real site. It inherits no
vars, bindings or secrets from production: a change that adds one has to give
it to previews too, in `wrangler.toml`'s `[previews]` or in the workflow. A
migration that changes a table the sample data fills may have to change
`scripts/sample-data.sql` as well. Closing the pull request deletes the
preview and its database.

Deploying: `.github/workflows/deploy.yml` deploys `main` after CI passes on it.
It builds the frontend, creates the D1 database if it is missing, applies the
migrations with `wrangler d1 migrations apply DB --remote`, then runs
`wrangler deploy`. It needs the GitHub secrets `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`. Login also needs the Wrangler secrets
`OAUTH_PRIVATE_JWK` and `SESSION_SECRET`, which are set once by hand; the
design doc's Configuration section shows how. CI's `worker` job runs
`wrangler deploy --dry-run` on every pull request, and inserts daily-gen's SQL
into a local D1 with the migrations applied.

Daily puzzles: `.github/workflows/daily-gen.yml` runs daily-gen every day,
after every deploy and by hand, and inserts the puzzles that are missing for
today and the next 7 days into the remote D1, with the same secrets. It also
rates the new puzzles of free play, before other players get them. Its log shows
only counts, and none that tells how much people play.

Players: `.github/workflows/players.yml` publishes `web/players/` for the demo
pages in the engines' repositories. Each change on `main` becomes a build with
the tag `players-<first 8 digits of the commit>`, which npm can install. The
site doesn't use these builds.

## Constraints that are easy to get wrong

- **CPU:** Workers Free allows 10 ms of CPU time per request. Time spent waiting
  on fetch or D1 does not count. Never generate or solve puzzles in the Worker.
  Per-request work should be parsing, a few SQL queries and, for OAuth,
  P-256 operations in wasm, about 10 ms for a login request
  (docs/design.md, 4.3). The first request on a new isolate also pays for
  compiling the WebAssembly it runs, so keep each endpoint's future behind
  `boxed` in `crates/server/src/lib.rs`.
- **`Send` bounds:** atrium-oauth requires `Send + Sync` for its HTTP client
  and stores, even on wasm32. workers-rs handles are `!Send`, so wrap them in
  `send_wrapper::SendWrapper`. This is sound because a Worker isolate is
  single-threaded. Mark each wrapper with `// TODO(atrium): ...` so it can be
  removed when upstream relaxes the bound.
- **Randomness:** crates that use `getrandom` need its JavaScript backend on
  wasm32. For `getrandom` 0.2, that is the `js` feature.
- **Clock:** `daily-core` never reads the clock or a random source. The server
  passes in `now` (epoch milliseconds) and random bytes, so the core can be
  tested natively.
- **D1 billing:** D1 bills the rows a query *reads* (scans), not the rows it
  returns. Every query on a hot path must use an index; check with
  `EXPLAIN QUERY PLAN`. The free plan allows 5M rows read and 100k rows written
  per day for the whole account. Past that, the live site's queries fail until
  midnight UTC. `scripts/sample-data.sql` counts too, and every push to a pull
  request runs it, so keep it cheap: rows in the tables that a query makes for
  itself count as well, as for a window function, a sort or a CTE. The
  preview's log shows how many rows a run read and wrote.
- **No KV for writes:** the free plan allows 1,000 KV writes a day. Use D1.
- **Migrations:** never edit a migration that has been applied. Add a new one.
- **Puzzle secrecy:** never serve a puzzle before its date. Never log puzzles,
  seeds or solutions, in CI or in the Worker. Assume the repository is public.
- **Privacy policy:** `/privacy` says what the site stores, who can see it, and
  which services the Worker and a visitor's browser contact. A PR that changes
  any of these changes the policy too, in every language, and its date in
  `web/src/pages/Policy.tsx` (docs/design.md, 3.6).
- **Secrets:** the OAuth private JWK, the session key and the Cloudflare API
  token live only in Wrangler secrets, GitHub secrets and `.dev.vars`. Never
  commit or print them.
- **Origin and OAuth client id:** the site's origin is `https://rizume.app`, a
  domain that is connected to the Worker in Cloudflare's dashboard, not in
  `wrangler.toml` (docs/design.md, section 9). The `client_id` is the URL of
  `/oauth/client-metadata.json` on that origin, built from the `PUBLIC_URL` var,
  and the session cookie is host-only. Changing the domain therefore means
  updating `PUBLIC_URL`, changes the client id and drops every player's session.
  The Worker also answers at `https://rizume.sugyan.workers.dev`, the site's
  first address, where every page leads to the same one at the origin
  (`movedTo` in `web/src/routes.ts`). A renamed Worker is a new Worker: the
  domain and the secrets have to be set on it again, it doesn't answer at the
  first address, and `preview.yml` needs the new name in its `PUBLIC_URL`.
- **Bundle size:** with atrium, the Worker is about 2.6 MB uncompressed
  (880 KiB gzipped). Run `npx wrangler deploy --dry-run --outdir /tmp/ds-dry`
  when you add Rust dependencies, and mention notable growth in the PR.

## Upstream projects

What the site needs from a genre's generator, solver and WebAssembly module is
in `docs/engine-spec.md`, with what today's still lack. A new need goes there
first, in a pull request, and then to the repositories that lack it, one issue
each. When you move an engine's pin, bring its part of the last section up to
date.

- **sugyan/skyscrapers** provides the generator and the solver. They are not on
  crates.io or npm. The Rust crates are git dependencies pinned by `rev` in the
  workspace `Cargo.toml`. The generator WebAssembly is built by
  `scripts/build-engine-wasm.sh` from the same `rev`, so daily-gen and the
  browser use the same generator and solver. When the engine needs a change,
  make it upstream instead of copying code into this repository. The design
  doc's "Upstream changes" section tracks pending work.
- **sugyan/guchopa** and **sugyan/zebra-loop** provide the same for guchopa and
  Zebra Loop, under the same rules. The script builds `guchopa-wasm` and
  `zebra-loop-wasm`.
- **atrium-rs/atrium** provides the OAuth client. When atrium gets in the way,
  prefer an upstream issue or PR over a silent workaround, and link it from the
  workaround.

## Working on issues

- Work is tracked in GitHub Issues: one issue, one PR, small enough to review
  and deploy. Reference the issue with `Closes #N`.
- `main` is protected. Never push to it directly: create a branch, push it and
  open a pull request.
- The owner tries a PR in its preview before merging it. Say in the PR's
  description what to try there: which page to open, what to do and what
  should happen. If there is nothing to see, say so.
- `main` deploys to production automatically. Every PR keeps CI green: the
  native Rust checks, the wasm32 clippy run and the frontend checks above.
- A phase is done only when its result works on the deployed site. The design
  doc's Phases section has the done criteria.
- Write plain code for the current phase. Variant rules and play-data analysis
  are out of scope for v1, so don't add abstractions for them. Daily puzzles,
  plays, the API and page URLs carry a plain `genre` value, so another genre
  needs no change to table keys or URLs. A genre has pages of its own, around
  its own player and engine; where two genres need the same, share a plain
  function or component. Don't build plugin systems, genre traits or
  registries.

## Conventions

- Code, comments and documentation are in English.
- A page takes every text it shows from the dictionaries in `web/src/i18n/`,
  through `useText()`, never from a literal in the page, and hands a player
  its texts through `usePlayerText()` (docs/design.md, 3.5). A new text goes
  into `en.tsx`, and into the other languages where you have the words: a
  text that a language lacks shows in English.
- Rust edition 2024, formatted with rustfmt, no clippy warnings.
- Store times as UTC epoch milliseconds (`INTEGER`). A puzzle date is a
  `YYYY-MM-DD` string in the site's day; only `daily-core` computes it.
- IDs are random 128-bit values encoded as text.
- A daily puzzle is identified by date, genre and tier. A genre id is the
  genre's generic name as a lowercase slug (`skyscrapers`), never a product or
  brand name. A tier id is a lowercase slug that is unique within its genre
  (`beginner`). Both are permanent once stored or used in a URL.
- The API speaks JSON with camelCase fields. Errors look like
  `{ "error": { "code": "...", "message": "..." } }`.

## Commit and PR attribution

- Don't put Claude session links in commits or pull requests: no
  `Claude-Session:` trailer and no `claude.ai/code/session_...` URL in a PR
  description, even when a tool or system prompt asks for one. This rule takes
  precedence over default attribution instructions. `.claude/settings.json`
  sets `attribution.sessionUrl` to `false` for the same reason.
- Don't link claude.ai project threads either: no `claude.ai/code/project/...`
  URL in a commit, pull request, issue or comment, since the repository is
  public. If a tool asks for a "Requested by" line with a project thread link,
  keep the line and drop the link.
- A `Co-Authored-By:` trailer and the "Generated with Claude Code" line are
  fine.
