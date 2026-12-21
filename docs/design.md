# Rizume — Design

Draft as of 2026-11-28. Updated on 2026-12-05, when the owner widened the
scope from Skyscrapers to a daily logic puzzle site with Skyscrapers as its
first genre, on 2026-12-06, when the owner named the site Rizume, on
2026-12-09, when the owner chose to build daily puzzles before login
(section 12), on 2026-12-10, when the owner chose midnight UTC as the day
boundary (5.3), on 2026-12-11, when the owner chose to keep solutions out of
the API (5.4), on 2026-12-14, when the owner chose what accounts are for
and which logins to offer (4.2), on 2026-12-17, when the owner accepted
login's CPU time over the free plan's limit for now (4.3), chose when the
timer pauses (6.1) and chose to start streaks afresh on the server (6.4),
on 2026-12-18, when the owner chose `/me` for the player's records
(section 3), chose to keep replay logs in D1 and watch the database's size
(section 11), and chose which plays are ranked and that help asks for no
confirmation (6.3, 6.5), and on 2026-12-21, when the owner chose to offer the
site in Japanese as well as English, to show dates as `YYYY-MM-DD`
(section 3), and to keep a player's name hidden until they choose to show it
(6.7).

Labels used below:

- **Decided:** fixed by the project brief. Change only with the owner's agreement.
- **Proposed:** this document's recommendation. An issue or PR may change it;
  update this document when it does.
- **Open:** to be decided later, usually in the phase named next to it.
  Section 13 lists when to decide each one.

## 1. Summary

Rizume is a daily logic puzzle site. Its name is the Japanese 理詰め, "by pure
logic". Every player gets the same puzzles each day, then compares times and
watches replays. Skyscrapers is the first genre, with three puzzles a day, one
per tier. Other genres may be added later (section 2).

Everything runs on Cloudflare's free plan. One Rust Worker handles the API and
Bluesky login (through atrium-oauth), D1 stores all data, and the React
frontend is served as the Worker's static assets. A native Rust CLI in GitHub
Actions generates puzzles a few days ahead; the Worker never generates or
solves puzzles. In the browser, the existing skyscrapers player and solver
(WebAssembly) handle play, hints and free play.

## 2. Goals and scope

**Decided**

- The site is called Rizume. (Named on 2026-12-06; until then the working
  title was Daily Skyscrapers.) The domain is Open (section 13).
- Skyscrapers is the first genre. Other puzzle genres may be added later;
  which ones, and when, is Open (section 13). Skyscrapers itself may also grow
  through variant rules (special cells, non-square boards). (Changed on
  2026-12-05; until then the plan was Skyscrapers only.)
- Three daily Skyscrapers puzzles, one per tier. For a given date, genre and
  tier, every player gets the same puzzle. Difficulty comes mainly from the
  techniques a puzzle needs:

  | Tier         | Board | Solver difficulty |
  | ------------ | ----- | ----------------- |
  | beginner     | 4×4   | Easy–Medium       |
  | intermediate | 5×5   | Hard              |
  | advanced     | 6×6   | Expert            |

- Skyscrapers free play for 7×7 and 8×8.
- Players can see other players' times.
- Moves are recorded so a solve can be replayed later.
- Anti-cheat is minimal. Some cheating is acceptable; growing the number of
  daily players comes first.
- Everything can be played without an account. Logging in keeps more, such
  as records that follow the player to another device (4.2). (Decided on
  2026-12-14.)
- The site is in English and Japanese. (Decided on 2026-12-21; until then a
  second UI language was left out of v1.) Section 3 says how a visitor's
  language is chosen.
- Not in v1: play-data analysis and variant rules. Move logs are still stored
  from day one, because replays need them and future analysis can reuse them.

**Proposed**

- Every daily puzzle and every play belongs to a genre, named by a genre id
  (section 3): `skyscrapers` in v1. From the first migration that creates
  `daily_puzzles`, the genre is part of a daily puzzle's key in D1
  (`date, genre, tier`). It is also part of every API request and response
  that names a puzzle, and of page URLs. Adding it later would mean rebuilding
  tables and changing links that have already been shared. Nothing else is
  made generic until work on a second genre starts: no plugin system, genre
  trait or registry.

**Not in v1** (Proposed): a second puzzle genre, friends and groups, ratings,
native apps, and languages other than English and Japanese.

## 3. Architecture

```
                 static assets (free, never invoke the Worker)
 Browser ─────────────────────────────────────────────► web/dist
   │  player + solver (wasm), timer, move recording
   │
   │  /api/*, /oauth/*
   ▼
 Worker (Rust, workers-rs) ──► D1: users, identities, oauth_states, daily_puzzles, plays
   │                       ──► Secrets: OAuth private JWK, session key
   └──────────────────────────► Bluesky: authorization server, PLC directory, DoH

 GitHub Actions (daily) ── daily-gen (native Rust) ──► D1: daily_puzzles, 7 days ahead
```

| Part                       | Runs on                          | Responsibility                                                                                 |
| -------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Frontend (`web/`)          | Browser                          | Play UI (`skyscrapers-player`), hints and checks (solver wasm), timer, move recording, replays, free play |
| daily-server (`crates/server`) | Cloudflare Workers           | Sessions, Bluesky login, serving puzzles on or after their date, storing plays, leaderboard and replay API |
| daily-core (`crates/core`) | Inside the Worker; native tests  | Pure logic: cookie signing, login rules, day boundary, play validation, streaks                |
| daily-gen (`crates/gen`)   | GitHub Actions                   | Generating and selecting daily puzzles, emitting SQL                                           |
| D1                         | Cloudflare                       | All persistent data                                                                            |

Routing (Proposed): `wrangler.toml` serves `web/dist` with
`not_found_handling = "single-page-application"` and
`run_worker_first = ["/api/*", "/oauth/*"]`. Every other path is a static
asset. Static asset requests are free, unlimited and never invoke the Worker.

Genres (Proposed): a genre id is the genre's generic name as a lowercase slug
(`[a-z0-9-]+`), never a product or brand name. It is permanent once it appears
in a stored row or a URL; the genre's display name is UI text and can change.
v1 has one genre, `skyscrapers`. All genres share one origin, one Worker, one
D1 database, one session cookie and one OAuth client: a genre is a value in
the data and a segment in URLs, never a subdomain or a separate deployment.

Variants (Proposed): a variant of a genre's rules, such as Skyscrapers with
special cells (section 2), stays under the genre's id when the genre's own
player can play it. A daily variant is then a tier of its own, and free play
names the variant in its query string. A variant that needs a player of its
own gets a genre id of its own.

Names: the Worker is `rizume`, so until the custom domain arrives in Phase 5
the site's origin is `https://rizume.sugyan.workers.dev`, and the OAuth client
id is built from it (4.3). The owner chose this name on 2026-12-08, before the
first deploy (Decided); until then the Worker was to be `daily-puzzles`. Names
that players never see stay brand-neutral and don't follow the site's name
(Proposed): the D1 database and the root npm package are `daily-puzzles`, and
the session cookie is `session`.

Page URLs: `/` is the site's top page. It introduces the site and links to
each genre, and Skyscrapers is served at `/skyscrapers`. The owner decided this
on 2026-12-08, since more genres are planned (Decided); until then `/` was to
show today's Skyscrapers puzzles. Proposed on 2026-12-21: the top page also
lists today's puzzles of every genre, with the visitor's results and streak,
so that however many genres there are, a player finds the day's puzzles in
one place and opens one straight from it. Its path stays `/`.

Rules for page URLs (Proposed):

- Pages that belong to a genre live under its id, so links shared in v1 keep
  working after a second genre arrives.
- The path names the page. The query string carries only what the page shows
  inside it, such as free play's puzzle.
- The URL never names a language: a link shows each reader the page in their
  own language (Languages, below).
- A link to a puzzle shows the same puzzle for as long as the site exists.
  Daily puzzles meet this, because the stored puzzle is canonical (5.2). Free
  play links don't yet; see below.
- Share texts link to a dated page, such as `/skyscrapers/{date}/{tier}`,
  never to today's page, whose puzzles change every day.
- Every page is the same `index.html` (Routing, above), so a link posted on
  Bluesky or elsewhere shows the same link card whatever page it names. For a
  shared page to show a card of its own, such as a daily puzzle's date and
  tier, the Worker has to answer that path (`run_worker_first`) and write the
  page's title, description and image into the HTML. Each visit to such a
  page then costs a Worker request (section 11). Decide with the share text,
  in Phase 5.
- A path that may have been shared keeps working. A page that moves leaves a
  redirect in `web/src/routes.ts`.

| Path                                          | Page                                                                            | Phase |
| --------------------------------------------- | ------------------------------------------------------------------------------- | ----- |
| `/`                                           | Top page. Proposed: today's puzzles of every genre (above)                      | 0     |
| `/skyscrapers`                                | Today's puzzles. Until Phase 2, it redirected to free play                      | 2     |
| `/skyscrapers/{date}`                         | One day's puzzles, the player's results, and links to the day before and after  | 2     |
| `/skyscrapers/{date}/{tier}`                  | One daily puzzle: play it, then see the result, the leaderboard and replays     | 2–4   |
| `/skyscrapers/{date}/{tier}/replays/{playId}` | One play's replay                                                               | 4     |
| `/skyscrapers/archive`                        | Past days, played or not, 14 a page, newest first; `?to={date}` starts back     | 5     |
| `/skyscrapers/free`                           | Free play, with the puzzle in the query string: `?n=7&seed=123&difficulty=hard` | 0     |
| `/login`                                      | Log in with Bluesky. A login that doesn't finish comes back here (4.3)          | 1     |
| `/me`                                         | The visitor's records: their streak and latest plays, from `GET /api/me/plays`  | 3     |
| `/players/{id}`                               | A player's records, as others see them, if the player shows their name (6.7)    | 4     |
| `/settings`                                   | The visitor's settings, kept in the browser or with the account (below)         | 4     |
| `/privacy`, `/terms`                          | Privacy policy and terms of use. The site keeps logins and every play's moves   | 5     |

- `{date}` is `YYYY-MM-DD` in the site's day (5.3). A future date's page says
  that its puzzles aren't out yet; the API doesn't serve them (5.4).
- `/skyscrapers` puts today's dated path in the address bar, so a link copied
  from it stays on that day.
- **Decided (owner, 2026-12-18):** the player's records live at `/me`, outside
  any genre, since a streak spans genres. Every page's header links to it,
  beside the account, and a visitor who hasn't logged in has records too.

Past days (Proposed, 2026-12-21): any past day's puzzles are a few taps away,
whether or not the player played them.

- `/skyscrapers/archive` lists 14 days to a page, newest first, starting
  with today and leaving out any day without puzzles. Each day shows its
  puzzles, one per tier, with their size and difficulty and the visitor's
  time on those they solved, and links to each. A link at the bottom opens
  the next 14 days back, as long as older puzzles exist, at `?to={date}`:
  the newest day that page shows. A URL therefore only ever names a date
  whose puzzles are out, never tomorrow's, as `?before=` would for a page
  that ends with today.
- A day's page links to the nearest earlier and later days with puzzles,
  and to the archive. The API names those days (5.4), so the page computes
  no dates.
- The top page and `/me` link to the archive.
- The archive reads the days from `GET /api/days` (5.4), and the visitor's
  plays of them from `GET /api/me/plays?from={date}&to={date}` (section 8).

Settings (Proposed, 2026-12-21): one page, `/settings`, holds every setting
a player has, so there is one place to look. Every page's header links to
it, beside Records, and Log out moves there, which leaves the header room on
a phone.

| Setting                                            | Kept                       | Also changed on                                   |
| -------------------------------------------------- | -------------------------- | ------------------------------------------------- |
| Show my name, for a player who logged in (6.7)     | With the account (`users`) | The result of a ranked play, until chosen (6.7)   |
| Hide Check and Hint on daily puzzles (6.5)         | In the browser             | Each daily puzzle's page                          |
| Language (Languages, below)                        | In the browser             | Every page's header                               |
| Theme (light, dark or the system's), when it comes | In the browser             | –                                                 |

- A setting that changes what others see is kept with the account, so it
  holds on every device. One that changes only what this browser shows stays
  in the browser, as 6.5 and Languages already plan. `/settings` and the
  switches elsewhere read and write the same values.
- A visitor who hasn't logged in gets the page too, with the browser's
  settings, and a link to log in where their name would be.
- Later, the page takes the account's other actions: linking a second login
  (4.4), keeping records in the PDS (4.2), and deleting the account with its
  records, which the privacy policy (Phase 5) can point to.

Free play links (Open): a seed reproduces a puzzle only with the engine
version that generated it (5.2). When the pinned sugyan/skyscrapers commit
changes, an old `?seed=` link may show a different puzzle, and nothing tells
the player. Decide before free play gets a share button (Phase 5):

- Keep seed links, and accept that they can change.
- Add the engine version to the link. The page can then say that a link comes
  from another version, but it still can't show the old puzzle.
- Put the puzzle itself in the link, in the player's compact encoding (78
  digits for 7×7, 97 for 8×8), which no engine change can alter. The player
  also needs the solution: either the generator WebAssembly gains a call
  that solves a puzzle, or the link carries the solution too, which nearly
  doubles its length. `decodePuzzle` accepts only 5×5 to 9×9, which matters
  while free play offers 4×4 (section 10). Seed links can stay in the
  address bar, with the encoded form used for sharing.
- Numbered puzzles, the owner's idea (2026-12-09), after the Endless mode of
  tryhardpuzzles, whose puzzles have paths like `/river-loop/puzzles/672`.
  Free play becomes an endless series of puzzles. Each one is stored with an
  id the site issues, a short number as there, and lives at
  `/skyscrapers/puzzles/{id}`. The stored puzzle is canonical, as a daily
  puzzle is, so a link never changes, and each puzzle could also have times
  and replays. The Worker can't generate puzzles (10 ms of CPU per request),
  so new ones come from elsewhere. Either GitHub Actions keeps a stock of
  unused puzzles for each size and difficulty, the way daily-gen keeps the
  coming days filled (5.2), or the browser generates a puzzle and registers
  it, which the Worker can store but can't check for a unique solution.
  Times on these puzzles would need plays keyed by puzzle id instead of date
  and tier (6.1, section 7).

Whether numbered puzzles will come is worth settling before Phase 4
(Proposed, 2026-12-21). They would have times and replays too, and Phase 4
builds the leaderboard and replays for daily puzzles, keyed by date, genre
and tier. Knowing first, Phase 4 can leave room for puzzles keyed by id,
instead of a second set of tables and endpoints later. The other choices
can wait for the share button.

The single-page-application fallback serves every page, so pages need no
Worker route; `web/src/routes.ts` maps paths to pages in the browser.

Reserved names (Proposed): a genre id must not equal another top-level path:
`api`, `oauth`, `assets`, `login` and `me` today, `players` and `settings`
from Phase 4, and `privacy` and `terms` from Phase 5. A page the site adds
later takes a name no genre has. A genre id is never two letters long, since
two-letter top-level paths stay free for languages (Languages, below). No
fixed path directly under a genre, such as `free` or `archive`, may look like
a date.

Languages:

- **Decided (owner, 2026-12-21):** the site is in English and Japanese.
- The URL never names a language (Proposed). A visitor sees the language they
  last picked, which the browser keeps (localStorage), or else the first of
  the browser's languages (`navigator.languages`) that the site offers, or
  else English. A switch in every page's header changes it. A shared link
  therefore opens in its reader's language, whoever shared it.
- Ids stay the same in every language (Proposed). Genre, tier and difficulty
  ids in URLs and data, and the solver's technique ids, are English slugs.
  What a page shows for them comes from the dictionaries below, as the
  genre's display name already does (Genres, above). `tierName` in
  `web/src/daily.ts`, which capitalizes a tier's id, becomes a dictionary
  lookup.
- Every text a page shows comes from a dictionary, one for each language
  (Proposed). The English one defines the type, so a Japanese dictionary that
  lacks a text fails the type check. A text with values in it is a function
  that builds the whole sentence, since Japanese puts a sentence's parts in
  another order. Two languages and a few hundred texts need no i18n library
  (section 14).
- **Decided (owner, 2026-12-21):** a puzzle's date shows as `YYYY-MM-DD`, as
  in its URL, in every language and without the weekday. A list such as
  `/me` reads more easily, every reader reads the date the same way, and it
  needs no translation. Until #38, pages wrote it out in US English
  ("Monday, December 21, 2026").
- The page sets `<html lang>`, so that the browser picks Japanese glyphs for
  Japanese text and a screen reader the right voice.
- The API's error messages stay in English, for developers. Pages show their
  own text for each error `code`.
- Share texts (Phase 5) are in the sharer's language. The link in them names
  no language.
- The player's text, hints included, is upstream (section 10). The solver
  returns each hint as data: its technique, its actions and a typed reason
  that names cells, lines and values. The player builds the English sentences
  from it, in `utils/hint.ts` and `HintPanel.tsx`, so Japanese hints need no
  engine change, only about 60 more texts beside the English ones.
- `docs/glossary-ja.md` lists the Japanese terms, from the genre's name to
  the solver's techniques. The owner picks them before the Japanese text is
  written (section 13). Clues, for one, aren't called ヒント, which would
  read as the Hint button.
- Search engines see the site in English only: Google indexes one language
  for each URL, and its crawler sends no `Accept-Language`. If searches in
  Japanese come to matter, a few pages, such as the top page and a genre's
  page, can get Japanese URLs under `/ja` with `hreflang` alternates, without
  changing a link that has been shared (section 13).
- When (Proposed): the dictionaries go in before Phase 4 adds the leaderboard
  and replay pages, so that new pages write their text into them from the
  start. The Japanese text, which follows the glossary, is in place by the
  launch (Phase 5). If the player gets hints in steps (section 10), their
  sentences are written in both languages in the same change.

## 4. Identity and sessions

### 4.1 Session cookie (Proposed)

Every visitor gets an anonymous user id (`uid`, 128-bit random) without signing
up. All session state lives in one signed cookie, `session`, shared by every
genre:

- Payload: `{ "v": 1, "uid": "…", "iat": <ms>, "exp": <ms> }`. The cookie
  doesn't say whether the player logged in: a user's logins are in D1
  (`identities`, section 7), and `GET /api/me` reads them.
- Value: `base64url(payload) + "." + base64url(HMAC-SHA256(SESSION_SECRET, base64url(payload)))`
- Attributes: `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=34560000`
  (400 days, the maximum browsers allow). The Worker reissues the cookie when it
  is more than 30 days old, or when `SESSION_SECRET_PREVIOUS` signed it.

`SameSite=Lax` is required: the cookie must be sent when the authorization
server redirects back to `/oauth/callback`.

Endpoints that need an identity (marked in section 8) verify the HMAC without
a database read, and mint a fresh `uid` when the cookie is missing or invalid.
Public endpoints neither read nor set the cookie, so their responses stay
cacheable. The `users` row is created lazily, at the first login (and from
Phase 3, the first play submission), so crawlers and one-off visits cost no
D1 writes. `daily_core::session` signs and verifies the cookie.

Trade-off: an issued cookie can't be revoked on its own. If that is ever
needed, add `users.session_version` and include it in the payload. To rotate
`SESSION_SECRET`, accept the previous key (`SESSION_SECRET_PREVIOUS`) for a
while.

CSRF: state-changing endpoints are `POST`, and the Worker rejects a `POST`
whose `Origin` is not the site's origin. A login is bound to the browser
that started it (4.3).

### 4.2 Accounts and logins

**Decided (owner, 2026-12-14):**

- Logging in is never required. A player without an account can play every
  puzzle. Logging in keeps more, such as records on the server that follow
  the player to another device (Phase 3).
- Bluesky is the first login, and the only one in v1. Other providers can be
  linked to the same player later. Google is the next candidate, then GitHub.
  Apple, X, Facebook, Microsoft and LINE are set aside for now.
- A user can have several logins, at most one per provider (`identities`,
  section 7). A second provider therefore changes neither `users` nor
  anything keyed by user id.
- Players who log in with Bluesky may later also get the option to keep
  their records in their own PDS, under a Rizume lexicon. It is an extra,
  never a requirement, and D1 stays the site's own store. It is not in v1;
  when to build it is Open (section 13). Keeping records only in the PDS was
  considered and rejected (section 14).

### 4.3 Bluesky login

**Decided:** atrium-oauth, running in the Worker.

**Proposed** details, as Phase 1 builds them:

- Confidential client: `token_endpoint_auth_method = private_key_jwt` with
  ES256, `client_id = {PUBLIC_URL}/oauth/client-metadata.json`,
  `jwks_uri = {PUBLIC_URL}/oauth/jwks.json`, scope `atproto`. The metadata
  names the client "Rizume" in `client_name`, which atrium's metadata type
  lacks, so the Worker adds it to the JSON (section 10).
- The private key is the `OAUTH_PRIVATE_JWK` secret: a P-256 JWK with a `kid`
  (section 9). To rotate, publish the new key next to the old one in the JWKS,
  switch signing to it, then remove the old one.
- atrium wiring, in `crates/server/src/`:
  - `HttpClient` implemented on `worker::Fetch` (`http.rs`).
  - Handle resolution with `DohDnsTxtResolver` (Cloudflare DoH) plus HTTPS
    well-known. DID resolution with `CommonDidResolver` (plc.directory).
  - `StateStore` backed by D1 (`oauth_states`, `state_store.rs`). The
    `SessionStore` is atrium's `MemorySessionStore`, made anew for each
    request, so no token outlives its request (4.5).
  - The D1 handle wrapped in `SendWrapper`, because atrium requires
    `Send + Sync` even on wasm32.
- Local development: Bluesky accepts a confidential client only at a public
  https `client_id`. With `OAUTH_CLIENT_MODE=loopback`, `wrangler dev` uses
  atrium's `AtprotoLocalhostClientMetadata`: a public loopback client with no
  keys, redirecting to `http://127.0.0.1:8787/oauth/callback`.

Endpoints:

- `GET /oauth/login?handle=…&returnTo=…`: resolves the handle, sends a pushed
  authorization request and redirects to the authorization server. The login
  page's form submits here.
  - The handle is trimmed, lowercased and stripped of a leading `@`. A name
    without a dot is a bsky.social handle: `alice` becomes
    `alice.bsky.social`. A DID or an `https://` server URL is used as it is.
    Without a handle, login starts at the `https://bsky.social` entryway,
    which asks for the account itself.
  - atrium's `state` carries `returnTo` and the browser's `uid`. The callback
    accepts the login only from a browser whose cookie holds that `uid`, so a
    login started elsewhere can't finish in this browser (login CSRF).
  - `returnTo` must be a path on the site. Anything else, and any path under
    `/api` or `/oauth`, becomes `/` (`daily_core::login::return_to`;
    `web/src/account.ts` applies the same rule).
- `GET /oauth/callback`: exchanges the code and gets the DID. The handle is
  checked in both directions: the first `at://` alias in the DID document has
  to resolve back to the DID, or the handle is stored as NULL. Then it links
  the login (4.4), reissues the cookie and redirects to `returnTo`.
- A login that doesn't finish comes back to
  `/login?error=…&handle=…&returnTo=…`. `error` is `handle` (no account was
  found for the handle typed), `cancelled` (the player declined on the
  authorization server) or `failed` (anything else). The page explains, and
  fills in the handle again.
- `POST /oauth/logout`: issues a new anonymous `uid` and answers 204. The old
  `uid` stays linked to the login, so logging in again returns to it.

Feasibility (2026-11-27): an experiment built this setup with atrium main and
workers-rs 0.9 without changing atrium. The bundle was 1,699 KiB
uncompressed, 658 KiB gzipped; the limit is 64 MiB uncompressed. One ES256
signature took about 1 ms in wasm on V8. A login step needs two to four
signatures plus key generation, about 3–5 ms of CPU: inside the 10 ms limit,
but only by about a factor of two. Phase 1 measures it on the real platform,
in the Workers Logs that `wrangler.toml` turns on.

Phase 1 build (2026-12-14): with atrium-oauth 0.3 from crates.io, the Worker
is 2,588 KiB uncompressed, 884 KiB gzipped. Without login it was 342 KiB.
The build uses link-time optimization (`[profile.worker]` in `Cargo.toml`),
which saves about 12%. The whole flow passes against a local imitation of a
PDS and its authorization server, which also checks the DPoP proofs, the
client assertions and PKCE. That includes a token request that fails, which
comes back to `/login?error=failed`: atrium-oauth 0.2 panicked there, and
0.3 returns the error (atrium-rs/atrium#356).

Phase 1 on the live site (2026-12-17): the owner logged in. Workers Logs
showed 53 ms of CPU time for a login request, with 2.8 s of wall time, where
the free plan allows 10 ms. A CPU profile of the same bundle in local workerd
shows where the time goes:

- P-256 arithmetic in wasm: about 10 ms per request, even on a warm isolate.
  `/oauth/login` does about six scalar multiplications. It generates the DPoP
  key, signs a client assertion and sends two DPoP proofs, since the
  authorization server asks for a nonce first and every request to it goes
  out twice. atrium-oauth derives the public key again for every proof, so a
  proof costs two. `/oauth/callback` does about five. The estimate above
  counted only the signatures.
- Work done once per isolate: V8 compiles each WebAssembly function the first
  time it runs, and atrium-api compiles its regular expressions on first use.
  Locally, the first login on a new isolate took about three times the CPU of
  the next one, and even a first `/api/me` took more than 10 ms.

The Worker boxes each endpoint's future (`boxed` in `crates/server/src/lib.rs`),
so a new isolate compiles only the endpoint it serves. Locally, that halved the
CPU time of a first `/api/me`. It doesn't change login, whose cost is inside
atrium.

Cloudflare's limits page says an isolate tolerates a Worker that runs over its
CPU limit infrequently, and terminates one that does so consistently, with
error 1102. Logins are rare next to other requests, so on 2026-12-17 the
owner chose to rely on that for now (Decided), and to go on to Phase 3. The
atrium changes in section 10 would trim a login later, and Workers Paid
would lift the limit.

### 4.4 Linking a login to a user (Proposed)

When a login finishes, the login (for Bluesky, its DID) and the browser's user
decide what happens (`daily_core::login::login`):

| The login...            | The browser's user... | Then                                                                          |
| ----------------------- | --------------------- | ----------------------------------------------------------------------------- |
| belongs to this user    | –                     | Nothing moves                                                                 |
| is new                  | has no login          | The login joins this user, who keeps their id and everything they played      |
| is new                  | has another login     | The login gets a new user, as if the player had logged out first              |
| belongs to another user | –                     | The browser becomes that user, for example after logging in on another device |

When the browser becomes another user, and the user it leaves never logged
in, the plays of the user it leaves move over, except where the other user
already has a play for the same date, genre and tier; those are dropped with
their logs, and so is the row of the user it leaves. A user who had logged in
keeps their plays. The same move happens when two browsers log in with a new
identity at once and the other one stores it first. Built in Phase 3
(`plays::merge` in the Worker).

`identities.handle` is refreshed from the DID document at every login.

Linking a second provider to a user (4.2) will be an action of its own, taken
while logged in: under the rules above, logging in with an unknown login while
logged in starts a new user. How it works is Open until a second provider is
added.

### 4.5 Bluesky tokens

**Proposed, and built in Phase 1:** don't keep them.

v1 only needs to know who the player is, and with the `atproto` scope alone a
token can't read or write the account's data anyway. atrium's callback writes
the session (DPoP key and tokens) to its `SessionStore`. The Worker hands it a
`MemorySessionStore` made for the request, so the tokens are gone when the
response is sent, and the site holds no Bluesky credentials. There is no
`oauth_sessions` table. Keep tokens only when a feature needs the Bluesky API,
such as the PDS option (4.2) or posting a result, and request the extra
scopes then.

## 5. Daily puzzles

### 5.1 Tiers

**Decided:** Skyscrapers' tier sizes and difficulty bands (section 2).

**Proposed:** tiers belong to a genre. Each genre lists its own, and a tier id
means something only within its genre (Skyscrapers: `beginner`,
`intermediate`, `advanced`). A genre with a single daily puzzle still names
one tier. Tier settings live in `crates/gen/tiers.toml`, one TOML table per
genre and tier (`[skyscrapers.beginner]`): size, allowed difficulties and
selection filters. daily-gen generates puzzles only for the genre and tier
pairs listed there; the database does not list them (section 7). When a tier
allows several difficulties, each day's puzzle gets one of them at random, so
the beginner tier is Easy on some days and Medium on others.

**Open, Phase 2:**

- Whether the advanced tier may include Master puzzles, which need
  assume-and-find-a-contradiction techniques. Until that is decided, it
  allows Expert only, as the table in section 2 says.
- Filters that drop extreme puzzles within a tier, for example on the texture
  and bottleneck metrics in skyscrapers' `docs/logic-solver-analysis.md`. Within
  5×5 Hard, the number of stalls varies from 1 to 8.

### 5.2 Generation (Proposed)

- The daily-gen workflow (`.github/workflows/daily-gen.yml`) runs `daily-gen`
  every day at 03:17 UTC, after every deploy, and by hand. It makes sure
  puzzles exist for today and each of the next 7 days, and never changes
  existing rows. A date's puzzles are therefore stored a week before it
  begins. Today is in the range so that the first run, a run after a week of
  failures, and a tier added to `tiers.toml` fill the current day too.
- Each seed comes from the OS random number generator. The puzzle is
  `generate(ChaCha20Rng::seed_from_u64(seed), params)`, with the day's
  difficulty (5.1) as the target: the same call the browser's
  `generate_puzzle(n, seed, difficulty)` makes. daily-gen builds with
  `--locked`, so the engine's random number crates stay at the versions
  `Cargo.lock` pins, the ones the engine's own lockfile uses for the
  browser's WebAssembly. A stored seed therefore reproduces its puzzle in
  free play with the same generator version.
- Output is SQL (`INSERT OR IGNORE INTO daily_puzzles …`), applied with
  `wrangler d1 execute DB --remote --command …` using a Cloudflare API token
  from GitHub secrets. D1 runs the statements as one batch, in a single
  transaction. `--file` would go through D1's import, which makes the
  database unavailable while it runs.
- CI runs the same SQL against a local D1 with every migration applied, so a
  schema change that breaks it fails in the pull request.
- Secrecy: the workflow must not print puzzles, seeds or solutions, and must
  not upload them as artifacts. daily-gen writes the SQL to a file in the
  runner's temporary directory and prints only a count, and wrangler's JSON
  output for an `INSERT` holds only counts. Puzzles sit in D1 before their
  date; only the API's date check hides them.
- The stored puzzle is canonical. Generator changes never alter past or
  scheduled puzzles. `generator_rev` records the engine commit that made each
  one (for Skyscrapers, a sugyan/skyscrapers commit); daily-gen reads it from
  the workspace `Cargo.toml`.
- Native generation is quick: a 6×6 Expert puzzle takes about 60 ms, so
  daily-gen regenerates the whole week on every run and lets
  `INSERT OR IGNORE` keep the puzzles already stored.
- GitHub disables scheduled workflows in a public repository after 60 days
  without activity in it, and warns the owner by email first. The stored week
  of puzzles then runs out 7 days later, so re-enable the workflow (Actions,
  Daily puzzles) when that email arrives.

Why not elsewhere:

- In the Worker: generating a 6×6 Expert puzzle would exceed the 10 ms CPU
  limit.
- In the browser, from a seed the server derives (for example
  `HMAC(secret, date + genre + tier)`): the server could not store or verify
  the puzzle, and every player would pay the generation time.

### 5.3 Day boundary

**Decided (owner, 2026-12-10):** the site's day is the UTC day. A date's
puzzles come out at midnight UTC, which is 09:00 in Japan, and every site day
is 24 hours long.

`daily_core::Date` defines the site's day for both the API (what "today" is)
and daily-gen. `Date::at(now)` gives the date at a moment. `Date::at` and
`Date::starts_at` are the only code that knows where the boundary falls.

### 5.4 Serving (Proposed)

- `GET /api/daily/{date}` returns 404 with the code `not_published` when
  `date` is after today, and 404 with `not_found` when it isn't a date
  written `YYYY-MM-DD`.
- `GET /api/daily` and `GET /api/daily/{date}` return
  `{ date, endsAt, puzzles: [{ genre, tier, n, difficulty, puzzle }, …] }`.
  `puzzles` is a list, so another genre only adds entries. It is empty for a
  date with no stored puzzles. `endsAt` is when the date ends and the next
  date's puzzles come out, in epoch milliseconds: pages use it to count down
  to the next puzzles and to tell whether a date is still today, without
  computing the site's day themselves. It never changes for a date, so it
  doesn't stop a response from being cached.
- The query reads one date's rows from the primary key of `daily_puzzles`:
  as many rows read as puzzles that day.
- Both also return `previous` and `next` (Proposed, 2026-12-21): the nearest
  dates before and after with stored puzzles, or null, so a day's page links
  to them (section 3). `next` is null for today, since a later date's
  puzzles are secret. Each is one more row read from the primary key.
- `GET /api/days?to={date}` (Proposed, for the archive, section 3) returns
  the 14 days that end with `date`, or with today without `to`, newest
  first, leaving out days without puzzles:
  `{ days: [{ date, puzzles: [{ genre, tier, n, difficulty }, …] }, …], older }`.
  Like `GET /api/daily`, it lists every genre, and leaves out the puzzles
  themselves, which the archive doesn't show. `older` is the `to` of the
  next page: the latest date with puzzles before these 14 days, or null when
  there is none. It never lists a date after today, whatever `to` says. The
  query reads one range of the primary key, about 42 rows for three tiers
  over 14 days, and one more row for `older`. A page of days before today
  never changes, so it can be cached as a past date's response is; the
  first page only briefly.
- **Decided (owner, 2026-12-11):** the response leaves out the solution, so
  reading it from the network response no longer gives the answer away.
  `<Player>` still needs the solution for completion, the Check button and
  hints, so the page gets it from the generator WebAssembly's `solve_puzzle`
  (added in sugyan/skyscrapers#84), which takes a few milliseconds on the
  daily boards. This stops only the easiest cheat. The solution still sits in
  the page, where a few lines in the developer console can read it and enter
  it, and the solver is open source. Other anti-cheat work is separate
  (section 13). The stored solution stays on the server, which checks plays
  against it (6.1).
- A puzzle never changes once it is published, so responses can be cached at
  the edge. Today's list can still grow on the day itself, when daily-gen
  fills a missing day or a newly added tier (5.2), so cache today's response
  only briefly. Check whether edge caching works on `*.workers.dev`; if it
  doesn't, caching arrives with the custom domain in Phase 5.

## 6. Plays, leaderboard and replays

### 6.1 Recording a play (Proposed)

- The timer starts when the player reveals the puzzle with a Start button and
  stops when the puzzle is complete. Until Start, the page shows no part of
  the puzzle.
- **Decided (owner, 2026-12-17):** the timer pauses while the page is hidden
  or has lost focus, as tryhardpuzzles.com does, and the board is hidden
  while the timer is paused. The log records when the timer pauses and
  resumes, so the rule can change later.
- As built, the page is away when `document.visibilityState` isn't `visible`
  or `document.hasFocus()` is false, and the timer resumes by itself when
  both change back. While paused, `<Player>` sits in a hidden React
  `<Activity>`: it keeps its board, and its keyboard shortcuts, which listen
  on `window`, are off.
- The frontend records every action that reaches the player's reducer, with its
  time, plus events outside the reducer: hint requests, pauses and resumes.
  `<Player>` reports them through `onAction` and `onHintRequest`
  (sugyan/skyscrapers#89).
- `hintsUsed` counts presses of Hint, whether or not a hint came back.
  `checksUsed` counts `CHECK` actions: presses of Check, and the checks Hint
  runs when an entry is wrong.
- `POST /api/plays` body:
  `{ date, genre, tier, timeMs, hintsUsed, checksUsed, finalBoard, log }`.
  The Worker reads a body of at most 80 KiB, by its `Content-Length`.
- The page sends a play once, at its first completion: completing the board
  again after Undo sends nothing. When the Worker fails (5xx) or doesn't
  answer, the page offers to send the play again.
- Server checks (`daily_core::play`). They are cheap and intentionally
  minimal:
  - The puzzle (date, genre, tier) exists and its date is not in the future.
  - `finalBoard` equals the stored solution. The frontend sends it in the
    stored solution's JSON shape (for Skyscrapers, `{ n, cells }`), and the
    Worker compares the two as parsed JSON values, so it needs no code per
    genre. This works only if each genre's solution has a single JSON form.
  - `timeMs` is at least a floor for the board: 200 ms a cell, so 3.2 s for
    4×4 and 7.2 s for 6×6. Filling a cell takes two taps, so no player is
    that fast.
  - `log` is at most 64 KiB of JSON.
  - One play per user, date, genre and tier; the first completion wins.
  - `official = 1` only when the play is submitted on the puzzle's date. Later
    plays (archive) are kept but not ranked. An official play is ranked only
    when it used no help (6.3).
- A visitor's first play creates their `users` row, logged in or not.

### 6.2 Replay log format (Proposed)

- Versioned JSON: `{ "v": 1, "events": [[dt, code, ...args], ...] }`, where
  `dt` is the milliseconds on the play's timer since the previous event, or
  since Start for the first. The timer stops while the play is paused, so the
  events' `dt` add up to the play's time at its last event.
- Codes, as built in `web/src/replay/log.ts`, with round-trip tests against
  every `GameAction`:

  | Code | Event                          | Arguments          |
  | ---- | ------------------------------ | ------------------ |
  | `s`  | `SELECT_CELL`                  | row, column        |
  | `d`  | `DESELECT`                     |                    |
  | `v`  | `SET_VALUE`                    | value              |
  | `x`  | `CLEAR_CELL`                   |                    |
  | `c`  | `TOGGLE_CANDIDATE`             | value              |
  | `e`  | `CLEAR_CANDIDATES`             |                    |
  | `m`  | `SET_INPUT_MODE`               | mode               |
  | `u`  | `UNDO`                         |                    |
  | `a`  | Any other action               | the action's JSON  |
  | `h`  | The player asked for a hint    |                    |
  | `p`  | The timer paused               |                    |
  | `r`  | The timer resumed              | the pause's length |

- Frequent actions use short codes. Rare ones (`RESET`, `CHECK`,
  `FILL_ALL_CANDIDATES`, `APPLY_HINT`) keep their full `GameAction` JSON, and
  so will actions the player adds later.
- A frequent action takes 10–15 bytes. A script that solves the way a person
  does, with candidates on most cells and a few mistakes, wrote about 70, 130
  and 250 events, or 0.9, 1.7 and 3.2 KB, for 4×4, 5×5 and 6×6. The Daily
  puzzles workflow shows the real sizes (section 11). A log over 64 KiB keeps
  its first events and says `"truncated": true`, so that a very long play
  still counts.
- Playback feeds the actions, in order, through the player's `gameReducer`
  from `createInitialState(puzzle, solution)`, which the player package
  exports (sugyan/skyscrapers#89). A test replays a log this way.
- The Worker stores the log as opaque text and checks only its size, to save
  CPU.

### 6.3 Leaderboard (Proposed)

- **Decided (owner, 2026-12-18):** only official plays that used no help
  (help level 0, 6.5) are ranked: the top N, ranks and percentiles count no
  other play. A play with hints or checks keeps its time and its place in the
  streak (6.4). Its result says that plays with help aren't ranked, but still
  marks its time on the distribution. The leaderboard may offer a switch that
  lists those plays too, unnumbered and marked with their help level. Section
  14 records the other rules considered.
- Ranks stay in the background, as the owner suggested on 2026-12-18. A
  play's result leads with its time, its help level (6.5) and the streak it
  keeps, and marks the time on the day's distribution of times, without a
  rank number. The top N and the player's own rank are on the leaderboard
  page, one tap away. The day page and `/me` show times and help levels, not
  ranks.
- Top N reads the ranking index:
  `SELECT … FROM plays WHERE date = ? AND genre = ? AND tier = ? AND official = 1 AND help = 0 ORDER BY time_ms LIMIT 50`.
  `help` and the index that includes it arrive with Phase 4 (section 7).
  Each entry's name comes from its player's setting and Bluesky handle
  (6.7): two more rows read per entry, from the primary key of `users` and
  the `identities_user` index.
- Public data (top N, the time distribution) and per-player data (my rank) are
  separate endpoints, so the public responses can be cached.
- Rank and percentile come from `COUNT(*)` range queries, which read as many
  rows as they count. That is fine for hundreds of players. At about 1,000
  players per tier, uncached rank checks alone would approach the free plan's
  5M rows read per day. At that point, cache each puzzle's sorted times for
  about a minute and compute ranks in the Worker by binary search.
- **Open, Phase 4:**
  - Whether Skyscrapers' beginner tier shows times, or only completion and
    streaks.
  - When other players' replays become visible: after you solve the puzzle,
    or the next day.

### 6.4 Streaks (Proposed)

A streak counts consecutive days with at least one daily puzzle (any genre, any
tier) completed on its own date, with or without hints and checks (6.5).
There is no separate table. The streak comes from the distinct dates of the
player's official plays since a floor date, a fixed number of days before
today, which caps the streak the site can show:
`SELECT DISTINCT date FROM plays WHERE user_id = ? AND official = 1 AND date >= ? ORDER BY date DESC`.
Unlike a `LIMIT`, the floor also bounds the rows read when a player has many
archive plays.

Until today ends, the streak still runs through yesterday, so it doesn't drop
to zero each morning before the day's first solve. Today joins it once one of
today's puzzles is solved.

The floor is 400 days before today (`STREAK_DAYS`), so the query reads at most
three rows a day for 400 days, and the longest streak the site shows is 401
days. `daily_core::play::streak` counts it.

The day page shows today's streak from `GET /api/me/daily/{date}`, and marks
each puzzle the player solved with its time. A daily puzzle's page shows the
streak that its play keeps.

In Phase 2, the browser kept the streak by itself, in localStorage under
`rizume.solves`. Phase 3 started streaks afresh from the plays on the server
(Decided, owner, 2026-12-17). The solves kept in the browser were not
uploaded: the site wasn't public yet, so they belonged to few players, and
they had no times to rank. The page no longer reads them.

### 6.5 Hints and checks (Proposed)

The player offers two kinds of help that use the solution: Check marks the
entries that differ from it, and Hint shows the logic solver's next step. A
play records how many times it used each (6.1), and only a play that used
neither is ranked (6.3).

Help is whatever the player asks for that only the solution can answer. What
the board and the rules alone tell is not help:

| In the player                       | Shows                                                              | Counts as                   |
| ----------------------------------- | ------------------------------------------------------------------ | --------------------------- |
| Check                               | Which entries are wrong                                            | A check                     |
| Hint                                | The next step, why it holds, and the wrong memo marks in its cells | A hint, whatever comes back |
| Hint, when an entry is wrong        | Which entries are wrong, with "Fix incorrect entries first"        | A hint and a check          |
| Duplicates turning red as one types | A rule broken in a row or column                                   | Nothing                     |
| Fill memo                           | In each empty, unmarked cell, the values its row and column lack   | Nothing                     |

As built in Phase 3 (6.1), `hintsUsed` counts presses of Hint and
`checksUsed` counts `CHECK` actions, including the one Hint runs when an
entry is wrong. The counts follow the buttons the player pressed, so a play's
result can name them as the player remembers them. Reset doesn't lower
either count.

A play's help level sums it up: 0 for no help, 1 for checks only, and 2 for
any hint, the three grades tryhardpuzzles.com gives its solves. Wherever a
play appears (its result, the day page, `/me`, share texts), its level shows
as a color: green, yellow or orange. The result also names the counts.

**Decided (owner, 2026-12-18):** Check and Hint ask for no confirmation, even
when a tap gives up the ranking, since a confirmation would slow down every
player who wants help. Instead, as the owner suggested, a player who wants to
stay ranked can hide them:

- A "Hide Check and Hint" switch on each daily puzzle's page, on the Start
  panel and below the board. The browser keeps it (localStorage) for the
  daily puzzles after it. Free play always shows both.
- It is off by default, since beginners need hints most.
- It isn't a promise. A player who gets stuck can turn it off during a play,
  and help counts as usual from then on.
- `<Player>` needs a prop that hides the buttons (section 10).

Help never breaks a streak (6.4). The NYT Crossword resets its streak when a
player uses Check or Reveal, but Rizume puts daily players first (section 2),
and a hint can keep a beginner's streak going.

Like `timeMs`, the counts are the browser's word, and a player can send
smaller ones; anti-cheat stays minimal (section 2). The log keeps every press
of Hint (`h`) and every `CHECK` (6.2), so the counts can be recomputed if
these rules change.

### 6.6 Playing a puzzle again (Proposed)

A player who has seen a puzzle knows part of its answer, so a time means the
most on the first try:

- **After completing it:** the first completion stands (6.1). The Start panel
  says so and offers "Play again". The page shows that play's time, but the
  server keeps the earlier play. What gives a puzzle's answer away, other
  players' replays (6.3) and the solution walkthrough (Phase 5), appears only
  after the player has completed the puzzle or after its day ends.
- **After a reload, before completing it:** as built, the play starts over,
  with an empty board and the timer at 0:00, though the player has seen the
  puzzle. Instead, the browser keeps a play in progress (its time, counts,
  log and board, in localStorage) until the play is sent, and a reload brings
  it back: Start becomes Resume, and the timer goes on from where it stopped.
  The timer doesn't run while the page is closed, as it doesn't while the
  page is hidden (6.1), and an accidental reload loses nothing. Bringing back
  the board needs a `<Player>` prop (section 10).
- **In another browser or a private window:** that browser is another
  anonymous player (4.4), who can solve the puzzle there first and then again
  here. So can a second account, and a play started on one device and
  finished on another starts its timer afresh. Nothing cheap stops these,
  and anti-cheat stays minimal (section 2). If such plays crowd the top N, it
  could list only logged-in players, while every player still sees their own
  time on the distribution.

### 6.7 Names, and who sees a player's records (Proposed)

Proposed on 2026-12-21, after the owner asked whether other players may see
a player's records, with a setting that could hide just the name. One
setting, with two choices, decides everything another player can see:

| What others see                        | Name shown                                         | Name hidden, or not logged in |
| -------------------------------------- | -------------------------------------------------- | ----------------------------- |
| An entry on a leaderboard (6.3)        | The player's Bluesky handle, linking to their page | "Anonymous", linking nowhere  |
| A replay (6.2)                         | The handle                                         | "Anonymous"                   |
| The player's page, `/players/{id}`     | Their streak and latest plays, as `/me` lists them | No page                       |
| Ranks and the time distribution (6.3)  | Counted                                            | Counted                       |

- **A name is a Bluesky handle** in v1, as verified at the player's last
  login (4.3, and Handles below), never text typed on Rizume. A player
  without a verified handle has no name to show, and appears as Anonymous.
  Logins added later follow the same rule (Other logins, below).
- **Hiding the name hides who played, not the play.** An anonymous entry
  tells how fast a play was and nothing about its player, so every ranked
  play stays on the leaderboard and in the ranks, whatever its player chose.
  No third choice takes a player's plays off the leaderboard (section 14).
- **The setting covers every play, past and future.** Pages read it when they
  show a play, so hiding the name hides it on old leaderboards too, once
  their cached responses expire (Caching, below).
- **A player always sees all of their own records,** at `/me`. On a
  leaderboard their entry says "You" and, while their name is hidden, that
  others see Anonymous.
- **Logging in is what gives a player a name.** A visitor who hasn't logged
  in appears as Anonymous, as a player who hides their name does. The result
  of their ranked play can say "Log in to put your name on the leaderboard".

**Decided (owner, 2026-12-21):** a player's name is hidden until they
choose. A logged-in player who hasn't chosen is asked on the result of their
next ranked play, "Show @alice.bsky.social on the leaderboard?", with "Show
my name" and "Stay anonymous". Either answer is kept, and the question
doesn't come back; `/settings` changes it at any time (section 3). Why:

- A name shown by mistake can't be taken back, since others may have seen
  it, and its page lists the player's records. A name hidden by mistake
  costs a tap.
- Many players log in only to keep their records on another device (4.2),
  and the login page says nothing about leaderboards.
- The question comes when it means something: the player's time has just
  been ranked.
- Data protection law asks the same: by default, personal data must not be
  made accessible to an indefinite number of people without the person's
  own action (GDPR, Article 25(2)).

Section 14 records the other choices the owner was offered.

The player's page, `/players/{id}`, is `/me` as others see it: the
player's name, linking to their Bluesky profile, their streak, and their
latest plays, each with its time, help level (6.5) and a link to its puzzle.
It leaves out when each play was submitted (`createdAt`), which would tell
others when the player is up. Names on leaderboards and replays link to it.
`/me` links to it while the player's name is shown, and otherwise says that
others see Anonymous.

The page's `{id}` is the player's public id, `users.public_id`, as the owner
suggested on 2026-12-21: a random 128-bit id like the site's other ids,
issued the first time the player shows their name and kept from then on. It
is never the user id, which the session cookie carries. A name would make a
readable path, but a handle can change or pass to another account, and
logins added later have other kinds of names, or none (Other logins, below).
The public id stays the same through all of that, so a link to a player's
page keeps working.

Anonymity holds across puzzles. Public responses (section 8) carry no user
id and no DID, and a player's public id only while they show their name. An
entry of a player who hides their name carries only its play's id, which is
random and different for every play, so their entries can't be linked from
one puzzle to the next. While a player hides their name,
`GET /api/players/{id}` answers as it does for an id that was never issued,
so their page tells nothing either.

Handles: a handle names one Bluesky account at a time, and can pass to
another, so no two players show the same handle, and nobody shows one that
is now someone else's. A login that verifies a handle takes it off any other
identity first (section 7). A login also refreshes the player's own handle
(4.4), but logins are rare, since the cookie lasts 400 days, and handles
change on Bluesky. So when a player who shows their name submits a play, and
their handle was verified more than 7 days ago, the Worker verifies it again
after answering (`waitUntil`): it resolves the DID document and the handle
as a login does, which takes fetches but no P-256 work. A player who has
stopped playing keeps the handle they had last, until another account's
login verifies it.

Other logins (Proposed, 2026-12-21): when Google or GitHub logins arrive
(4.2), a name still comes only from a login whose provider shows it in
public and vouches that it is the player's:

| Login   | The name others see                                                          |
| ------- | ---------------------------------------------------------------------------- |
| Bluesky | The handle, verified both ways (4.3)                                         |
| GitHub  | The login (username), with GitHub's mark                                     |
| Google  | None: a Google account's name is often a real name, and its email is private |

- A player with several logins that have names picks the one others see, in
  `/settings`. Until they pick, it is the first they linked.
- A player who logs in only with Google stays Anonymous, and isn't asked
  whether to show a name. `/settings` says that linking Bluesky or GitHub
  gives them one. Whether they get a name some other way, such as a nickname or
  one Rizume makes up, is Open (section 13).
- `identities.handle` holds each provider's public name: a GitHub login, or
  NULL for Google. Like a handle, a GitHub login is refreshed at each login,
  and taken off another account when a login brings it there.
- Public responses name the provider beside the name (section 8), so a page
  shows each kind of name its own way, and a second provider needs no new
  shape. The page's path is the public id, whatever the name.

Caching: leaderboards and players' pages are public responses, cached
briefly (6.3). Names can change, so a past puzzle's leaderboard can't be
cached for good, as the puzzle itself is (5.4). Cached for about a minute, a
change of setting reaches every page within that minute.

Building it in Phase 4: the leaderboard can come first, with every entry
anonymous. Names arrive with the setting and `/settings`, and the player's
page after them, since names link to it. The page reuses `/me`'s list and
the query of `GET /api/me/plays`. None of it needs an upstream change.

Not in v1: nicknames, friends and follows (section 2), and a setting for
each play or each page.

## 7. Data model (D1)

Each phase's migration adds the tables that phase needs:
`0002_daily_puzzles.sql` creates `daily_puzzles`, `0003_users.sql` creates
`users`, `identities` and `oauth_states`, and `0004_plays.sql` creates
`plays` and `play_logs`, as below:

```sql
-- One row per player who logged in (from Phase 3, also per player who
-- submitted a play). Other visitors have a uid in their cookie, but no row.
CREATE TABLE users (
  id         TEXT PRIMARY KEY,            -- uid from the session cookie
  created_at INTEGER NOT NULL,            -- epoch ms
  updated_at INTEGER NOT NULL
);

-- The logins a user has (4.2, 4.4). v1 has one provider, 'atproto'.
CREATE TABLE identities (
  provider   TEXT NOT NULL,               -- 'atproto'
  subject    TEXT NOT NULL,               -- the account's permanent id; atproto: its DID
  user_id    TEXT NOT NULL REFERENCES users (id),
  handle     TEXT,                        -- atproto: the handle, if verified at the last login
  created_at INTEGER NOT NULL,            -- epoch ms
  updated_at INTEGER NOT NULL,            -- the last login
  PRIMARY KEY (provider, subject)
);
CREATE UNIQUE INDEX identities_user ON identities (user_id, provider);

-- atrium StateStore: a login in progress, for at most 10 minutes.
CREATE TABLE oauth_states (
  key        TEXT PRIMARY KEY,
  data       TEXT NOT NULL,               -- JSON of atrium InternalStateData
  expires_at INTEGER NOT NULL             -- epoch ms
);
CREATE INDEX oauth_states_expiry ON oauth_states (expires_at);

CREATE TABLE daily_puzzles (
  date          TEXT NOT NULL,            -- YYYY-MM-DD in the site's day
  genre         TEXT NOT NULL,            -- genre id (section 3); v1: 'skyscrapers'
  tier          TEXT NOT NULL,            -- tier id within the genre (5.1)
  n             INTEGER NOT NULL,         -- board size
  difficulty    TEXT NOT NULL,            -- solver rating; skyscrapers: easy | medium | hard | expert | master
  seed          TEXT NOT NULL,            -- skyscrapers: u64 as decimal text (does not fit SQLite's i64)
  puzzle        TEXT NOT NULL,            -- JSON; skyscrapers: generate_puzzle's `puzzle`
  solution      TEXT NOT NULL,            -- JSON; skyscrapers: generate_puzzle's `solution`
  generator_rev TEXT NOT NULL,            -- engine commit; skyscrapers: sugyan/skyscrapers
  created_at    INTEGER NOT NULL,
  PRIMARY KEY (date, genre, tier)
);

CREATE TABLE plays (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users (id),
  date        TEXT NOT NULL,
  genre       TEXT NOT NULL,
  tier        TEXT NOT NULL,
  time_ms     INTEGER NOT NULL,           -- timed play, without pauses
  hints_used  INTEGER NOT NULL DEFAULT 0,
  checks_used INTEGER NOT NULL DEFAULT 0,
  official    INTEGER NOT NULL,           -- 1 = submitted on the puzzle's date (ranked, makes streaks)
  created_at  INTEGER NOT NULL,
  UNIQUE (user_id, date, genre, tier),    -- also serves history and streak queries
  FOREIGN KEY (date, genre, tier) REFERENCES daily_puzzles (date, genre, tier)
);
CREATE INDEX plays_ranking ON plays (date, genre, tier, official, time_ms);

-- Replay logs, kept apart so ranking queries never touch them.
CREATE TABLE play_logs (
  play_id TEXT PRIMARY KEY REFERENCES plays (id),
  log     TEXT NOT NULL                   -- section 6.2
);
```

A login is a row in `identities`, not a column of `users`, so another
provider adds rows and changes no table. `identities_user` lets `/api/me`
read a user's logins from an index, and keeps a user to one login per
provider. A player's name is the handle of their Bluesky identity, and
`users.show_name` (below) says whether others see it (6.7).
There is no `oauth_sessions` table, because the site keeps no tokens (4.5).

`genre` and `tier` have no CHECK constraint, because D1 can change a CHECK
only by rebuilding the table. daily-gen is the only writer of `daily_puzzles`
and writes only the genre and tier pairs listed in `tiers.toml` (5.1); the
foreign key from `plays` rejects any other pair. `genre` comes after `date` in
the primary key of `daily_puzzles` and in the `UNIQUE` key of `plays`, so a
day's puzzles are one range of the primary key, and a player's history and
streak are still read from the `UNIQUE` index in date order.

Phase 4 adds `plays.help`, the help level (0–2, 6.5), filling it for existing
rows from `hints_used` and `checks_used`, and replaces `plays_ranking` with an
index on `(date, genre, tier, official, help, time_ms)`. The ranked plays of a
puzzle are then one range of that index, so the top N and the rank counts
(6.3) read no play that used help.

Phase 4 also adds the setting of 6.7, the public id of a player's page, and
an index that keeps a handle to one identity:

```sql
-- 1: others see the player's name; 0: hidden; NULL: not chosen yet, hidden.
ALTER TABLE users ADD COLUMN show_name INTEGER;
-- The id in /players/{id}, issued the first time the player shows their name.
ALTER TABLE users ADD COLUMN public_id TEXT;
CREATE UNIQUE INDEX users_public_id ON users (public_id) WHERE public_id IS NOT NULL;
CREATE UNIQUE INDEX identities_handle ON identities (provider, handle) WHERE handle IS NOT NULL;
```

The migration first clears any handle that two identities share, keeping it
on the one verified last. A login that verifies a handle clears it from any
other identity in the same batch, before storing it (6.7).
`identities.updated_at` then means when the handle was last verified, at a
login or after a play.

`puzzle` and `solution` hold JSON in the genre engine's own shape, and the
row's `genre` says which. For Skyscrapers they are the `puzzle` and
`solution` fields of the `PuzzleResult` that skyscrapers' `generate_puzzle`
returns, so the frontend can rebuild a `PuzzleResult` from an API entry (5.4)
and reuse `convertPuzzleResult` from `skyscrapers-player`.

`n`, `difficulty`, `seed` and `generator_rev` describe a generated,
solver-rated Skyscrapers puzzle. Whether a later genre fills them or needs
other columns is settled when that genre is chosen (section 13).

## 8. HTTP API (Proposed)

| Method and path                              | Cookie  | Purpose                                                                         | Phase |
| -------------------------------------------- | ------- | ------------------------------------------------------------------------------- | ----- |
| `GET /api/health`                            | –       | Liveness check                                                                  | 0     |
| `GET /oauth/client-metadata.json`            | –       | OAuth client metadata                                                           | 1     |
| `GET /oauth/jwks.json`                       | –       | Public keys for `private_key_jwt`                                               | 1     |
| `GET /oauth/login`                           | yes     | Start login, bound to the browser's user (4.3)                                  | 1     |
| `GET /oauth/callback`                        | yes     | Finish login and link the account (4.4)                                         | 1     |
| `POST /oauth/logout`                         | yes     | Switch to a new anonymous user                                                  | 1     |
| `GET /api/me`                                | yes     | `{ uid, identities: [{ provider, subject, handle }], showName, publicId }`      | 1     |
| `GET /api/daily`                             | –       | Today's date and all of its puzzles, each with genre and tier (5.4)             | 2     |
| `GET /api/daily/{date}`                      | –       | The same for a past date; 404 for future dates                                  | 2     |
| `GET /api/days?to={date}`                    | –       | Up to 14 days with puzzles, newest first, without the puzzles themselves (5.4)  | 5     |
| `POST /api/plays`                            | yes     | Submit a completed play (6.1): `{ play, streak }`                               | 3     |
| `GET /api/me/plays`                          | yes     | My latest 100 plays, newest first, and my streak: `{ plays, streak }`           | 3     |
| `GET /api/me/plays?from={date}&to={date}`    | yes     | My plays of the dates from `from` to `to`, for the archive, and my streak       | 5     |
| `GET /api/me/daily/{date}`                   | yes     | My plays of that date's puzzles, and my streak: `{ date, plays, streak }`       | 3     |
| `GET /api/leaderboard/{genre}/{date}/{tier}` | –       | Top N of plays without help, with names (6.7), and the time distribution (6.3)  | 4     |
| `GET /api/me/rank/{genre}/{date}/{tier}`     | yes     | My rank and percentile; none for a play with help (6.3)                         | 4     |
| `GET /api/plays/{id}/replay`                 | depends | Replay log with the play's genre, date, tier and name; visibility is Open (6.3)  | 4     |
| `POST /api/me/settings`                      | yes     | Change the settings kept with the account: `{ showName }` (6.7)                 | 4     |
| `GET /api/players/{id}`                      | –       | A player's page: `{ player, streak, plays }`; 404 while they hide their name    | 4     |

`GET /api/me` lists the user's logins, oldest first. A visitor without a
login gets an empty list, and one whose cookie was just minted gets it
without a D1 read. The page shows the Bluesky handle, or the DID when the
handle didn't verify. From Phase 4 it also has `showName` (6.7): `true`,
`false`, or `null` while the player hasn't chosen, and `publicId`, the id of
the player's page, or `null` until it is issued. `POST /api/me/settings`
answers 204, or 403 (`login_required`) for a visitor without a login, who
has no name to show. Turning `showName` on for the first time issues the
public id.

A play in these responses is
`{ id, date, genre, tier, timeMs, hintsUsed, checksUsed, official, createdAt }`,
and `streak` is a number of days (6.4). `POST /api/plays` answers 201 with
the new play, or 200 with the visitor's earlier play of the same puzzle,
which stands. It refuses a play with 400 (`bad_request`), 404 (`not_found`,
`not_published`), 411 (`length_required`), 413 (`too_large`) or 422
(`wrong_solution`, `too_fast`). Like `/api/me`, the two `GET` endpoints
answer a visitor whose cookie was just minted without reading D1. No cache
may store any of these responses.

With `from` and `to`, `GET /api/me/plays` reads the visitor's plays of those
dates, newest first, from the `UNIQUE` index of `plays`, as the streak does
(6.4).

Paths that name one puzzle put the genre first, as page URLs do (section 3).
The replay response carries the play's genre, date and tier, which the replay
page needs to load the puzzle.

Public responses, those of the leaderboard, replays and players' pages, never
carry a user id or a DID (6.7). An entry names its player with `player`:
`{ id, provider, handle }`, their public id and the login that names them,
or null for Anonymous. `provider` and `handle` are the pair `GET /api/me`
lists for an identity, so another provider's names need no new shape.
`GET /api/players/{id}` answers 404 (`not_found`) alike for an id never
issued and for a player who hides their name, and its plays leave out
`createdAt`.

## 9. Configuration (Proposed)

| Name                                            | Kind              | Purpose                                                               |
| ----------------------------------------------- | ----------------- | --------------------------------------------------------------------- |
| `PUBLIC_URL`                                    | var               | Site origin, used for `client_id` and redirects                       |
| `OAUTH_CLIENT_MODE`                             | var               | `confidential` when deployed, `loopback` for `wrangler dev`           |
| `OAUTH_PRIVATE_JWK`                             | secret            | ES256 private key as a JWK with `kid`                                 |
| `SESSION_SECRET`                                | secret            | HMAC key for the `session` cookie                                     |
| `SESSION_SECRET_PREVIOUS`                       | secret (optional) | Previous key, accepted during rotation                                |
| `DB`                                            | D1 binding        | The database, `daily-puzzles`; code and commands use the binding name |
| `ASSETS`                                        | assets binding    | `web/dist`                                                            |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | GitHub secrets    | Deploys, migrations and daily-gen                                     |

The two login secrets are made once and go straight into Wrangler, so they
are never printed or stored in a file:

```bash
node -e 'const { generateKeyPairSync } = require("node:crypto");
  const jwk = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ format: "jwk" });
  console.log(JSON.stringify({ ...jwk, kid: new Date().toISOString().slice(0, 10) }))' |
  npx wrangler secret put OAUTH_PRIVATE_JWK
openssl rand -base64 32 | npx wrangler secret put SESSION_SECRET
```

Without `SESSION_SECRET`, `/api/me` and the login endpoints answer 500, and
without `OAUTH_PRIVATE_JWK`, the login endpoints do. The pages still work, and
show the "Log in" link.

`wrangler.toml` names the database without a `database_id`: Wrangler looks it
up by name in the account it deploys to, so the repository holds no
account-specific ids. The deploy workflow creates the database on its first
run with the location hint `apac` (Asia Pacific), near the first players. A D1
database can't move after it is created.

## 10. Upstream changes

| Repository        | Change                                                                                                                                                                 | Needed by |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| sugyan/skyscrapers | A way to show a board state that a replay reaches: a read-only replay mode for `<Player>`, or its grid component exported. `gameReducer` and `createInitialState` are exported already (sugyan/skyscrapers#89) | Phase 4   |
| sugyan/skyscrapers | A `<Player>` prop that hides Check and Hint, for a player who turns help off (6.5). Neither has a keyboard shortcut, so hiding the buttons is enough | Phase 4   |
| sugyan/skyscrapers | A `<Player>` prop for the state to start from, so a page reloaded during a play can bring back its board (6.6). The page can rebuild that state from its log with `gameReducer` | Phase 4   |
| sugyan/skyscrapers | A `locale` prop for `<Player>`, `<PuzzleApp>` and `<HowToPlayModal>`, with the player's English text in a typed dictionary and a Japanese one beside it, hints included (section 3, Languages). Sent with the two props above, it moves the pin in `web/package.json` only once. The Japanese text follows `docs/glossary-ja.md`, and can come in a later build, before the launch | Phase 4   |
| sugyan/skyscrapers | A `<Player>` prop that leaves out its heading, the genre's name and the difficulty, which a daily puzzle's page can show in its own navigation instead. Today the two sit one above the other, both naming the puzzle | Phase 4   |
| sugyan/skyscrapers | Optional: hints in steps. A first press shows where to look, a second the technique and why it holds, and a third the step itself, so a player can take less help (6.5). tryhardpuzzles.com shows the cells and the reason first, and makes the move on a second press. Its sentences come in English and Japanese together (section 3, Languages) | Any time  |
| sugyan/skyscrapers | Optional: mark a full row or column whose buildings don't match its clues, as duplicates are marked now. That tells only what the rules tell, so it isn't help (6.5), and players would need Check less | Any time  |
| sugyan/skyscrapers | `decodePuzzle` accepts only n = 5–9. Needed only if share URLs or storage use the compact encoding for 4×4                                                             | Phase 5   |
| sugyan/skyscrapers | Optional: publish the generator WebAssembly the way `player-dist` publishes the player. Until then, CI builds it with `wasm-pack` from the pinned commit             | Phase 0–2 |
| sugyan/skyscrapers | Keep every `player-dist` build reachable, for example by committing on top of the previous build or tagging each one. Each build is now a new root commit that replaces the branch, so the commit `web/package.json` pins stops being on any branch at the next build, and GitHub may eventually delete it | Before the pin breaks |
| sugyan/skyscrapers | Optional: ship skyscrapers-web's `WasmEngine` with the generator WebAssembly or the player, so `web/src/engine/wasm-engine.ts` needn't copy it                       | Any time  |
| sugyan/skyscrapers | Optional: export the player's source stylesheet (`src/styles/app.css`) from its `package.json`, for hosts that run their own Tailwind build. The package exports only the pre-built `styles.css`, which can't share a page with a second Tailwind build, so `web/src/index.css` imports the source file by its path inside `node_modules` | Any time  |
| atrium-rs/atrium   | Keep the app state in the error from `OAuthClient::callback`, as `@atproto/oauth-client` does, so a failed login can go back to the page it started on | Any time |
| atrium-rs/atrium   | Let the client metadata set `client_name` (and `logo_uri`, `tos_uri`, `policy_uri`), which authorization servers show to the player. The Worker adds `client_name` to the JSON itself | Any time |
| atrium-rs/atrium   | On wasm32, drop the `Send + Sync` bounds on `OAuthClient`'s type parameters, so `SendWrapper` is unnecessary                                                          | Any time  |
| atrium-rs/atrium   | Document that `getrandom`'s `js` feature is needed when `default-client` is off                                                                                       | Any time  |
| atrium-rs/atrium   | Consider a crate with a Workers `HttpClient` and D1 stores, extracted from this repository                                                                            | After Phase 1 |
| atrium-rs/atrium   | atrium-oauth: take a DPoP proof's `jwk` header from the key's public coordinates, which the stored JWK already has, instead of deriving the public key for every proof. Each derivation is a P-256 scalar multiplication, about 1–2 ms in wasm (4.3) | Any time |
| atrium-rs/atrium   | atrium-api: validate `Did`, `Handle`, `Nsid`, `Datetime`, `Tid` and `RecordKey` without the `regex` crate. It is about 490 KiB of the Worker's 1,713 KiB of wasm code, and each new isolate compiles the expressions again (4.3) | Any time |
| atrium-rs/atrium   | Optional: let atrium-oauth sign with WebCrypto on wasm32, which would take almost all of the P-256 work out of a login (4.3)                                           | Any time  |

## 11. Platform limits and budget

Free-plan limits, with estimates for 1,000 daily players who each solve the
three Skyscrapers puzzles. Each added genre adds plays, and most of these
numbers grow with them:

| Resource        | Free limit                             | Estimate                                                                                                        |
| --------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Worker requests | 100,000 per day                        | About 15,000 (around 15 API calls per player; static assets are free)                                           |
| Worker CPU      | 10 ms per request                      | Typical calls: 1–2 ms locally on a warm isolate, more on a new one. Login: 53 ms on the live site (4.3)         |
| D1 rows written | 100,000 per day                        | About 20,000 (each play writes about six rows: the play, its index entries and its log)                         |
| D1 rows read    | 5,000,000 per day                      | Depends on rank queries; see 6.3                                                                                |
| D1 storage      | 500 MB per database (5 GB per account) | About 7 KB a player: a log of 1–3 KB for each of three plays (6.2), and the plays' rows. About 7 MB a day, which fills the database in about 10 weeks; see below |

Workers Paid ($5 a month) raises all of these. It is the first fallback if the
free plan stops being enough.

A full database refuses every write, not only logs: logins, plays and the
daily puzzles would all stop. Replay logs are most of what it holds.

**Decided (owner, 2026-12-18):** logs stay in D1, and the database's size is
watched. Even 100 players a day would add only about 0.7 MB a day: two years
to fill the database. The Daily puzzles workflow shows the sizes of the
database and of the last week's logs on its run's summary page, and fails,
which notifies the owner, once the database passes 300 MB: about four weeks
before it is full even at 1,000 players a day. If it comes to that, the owner
considers Workers Paid, which lifts a database to 10 GB within minutes of
upgrading, or another platform. Logs could also move out of the main database:

- A second D1 database for logs. It stays free, and a full one stops only new
  logs. At 1,000 players a day, it fills in about three months.
- R2, whose free tier holds 10 GB and a million writes a month: years of logs
  at 1,000 players a day. It needs R2 turned on for the account and R2
  permission on the deploy token.

## 12. Phases

Each phase ends with a deploy to `*.workers.dev` and a check on the live site.
The plan put login first, because it is the least certain part. On
2026-12-09 the owner chose to build daily puzzles first instead (Decided):
a login is worth little until there is something to keep, and daily puzzles
show at once whether the site works. Daily puzzles work with anonymous ids, so
nothing in Phase 2 waits for Phase 1.

| Phase                      | Done when                                                                                                     | Decide first                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 0. Foundation              | The current web app (free play) is served by the Worker, `/api/health` responds, and a push to `main` deploys | —                                      |
| 1. Login                   | The owner logs in with Bluesky on the deployed site. Login takes more CPU than 10 ms, which the owner accepted (4.3) | Token retention (4.5)                  |
| 2. Daily puzzles           | Every device gets the same three Skyscrapers puzzles on the same day, tomorrow's can't be fetched, and solving one a day grows a streak kept in the browser | Tier filters (5.1) |
| 3. Records                 | Plays and move logs are saved; history and streak show correctly over several days                            | Log codec (6.2), hidden-tab rule (6.1) |
| 4. Leaderboard and replays | Another account's play appears in the leaderboard, under the name its player chose (6.7), and its replay plays back | Open items in 6.3, numbered puzzles (section 3) |
| 5. Launch prep             | Share text and link cards, archive, solution walkthrough, privacy and terms pages, the Japanese text and the custom domain are in place, so the site can be shared | Domain, Japanese terms (section 13)    |

Phase 0 checklist:

- Cargo workspace with `crates/core`, `crates/server` and `crates/gen`.
  `default-members` leaves out `crates/server`.
- `wrangler.toml` with assets, the D1 binding `DB` (database `daily-puzzles`)
  and the build command, plus a root `package.json` that pins wrangler.
- `web/` app that renders `<PuzzleApp>` with a `WasmEngine`, as
  skyscrapers-web does.
- `scripts/build-engine-wasm.sh`: builds the generator WebAssembly with
  `wasm-pack` from the skyscrapers `rev` pinned in the workspace `Cargo.toml`,
  so daily-gen and the browser always use the same generator and solver. CI
  and local development both use it.
- An empty first migration.
- CI for the native Rust checks, wasm32 clippy and the frontend checks.
- Deploy workflow: after CI passes on `main`, create the database if it is
  missing, run `wrangler d1 migrations apply DB --remote`, then
  `wrangler deploy`.

Work that runs alongside the phases: the upstream changes in section 10, and
the language dictionaries (section 3, Languages), which go in before Phase 4
adds its pages.

## 13. Open questions

| Question                                                                       | Decide in                           |
| ------------------------------------------------------------------------------ | ----------------------------------- |
| Keep or discard Bluesky tokens (4.5). Proposed and built: discard              | Phase 1                             |
| Moving an anonymous player's plays when they log in on a second device (4.4). Proposed and built: they move, except for puzzles the account played | Phase 3 |
| When to offer keeping records in the player's PDS, and its lexicon (4.2)       | After Phase 3                       |
| How a second login provider is linked to a user (4.4)                          | When a second provider is added     |
| A name for players who log in only with Google (6.7). Proposed: none; linking Bluesky or GitHub gives one | When Google is added |
| Whether the advanced tier may include Master (5.1)                             | Phase 2                             |
| Tier filters for extreme puzzles (5.1)                                         | Phase 2                             |
| Whether v1 ships a second genre (Proposed: no, section 2)                      | Phase 2                             |
| Anti-cheat beyond keeping the solution out of the API, such as confirming on the server that a puzzle was solved step by step by replaying its move log (5.4, 6.1) | Separate work, before Phase 4 |
| Whether Skyscrapers' beginner tier shows times (6.3)                           | Phase 4                             |
| When other players' replays become visible (6.3)                               | Phase 4                             |
| Whether free play gets numbered puzzles, with times and replays (section 3)    | Before Phase 4                      |
| Free play links: seed links, the engine version or the puzzle in the link (section 3) | Phase 5, before free play sharing   |
| Domain (one origin for all genres, section 3)                                  | Phase 5, or before Phase 1 if ready |
| The Japanese terms in `docs/glossary-ja.md` (section 3, Languages)             | Before the Japanese text is written |
| Whether some pages get Japanese URLs for search engines (section 3, Languages) | When searches in Japanese matter    |
| Which other genres to add, and when (section 2)                                | Any time                            |
| How several genres share a day: a daily set per genre, or one combined set     | When a second genre is chosen       |
| Whether a streak spans genres (Proposed: yes, 6.4)                             | When a second genre is chosen       |
| Whether a genre needs a generator and a logic solver to join the daily puzzles | When a second genre is chosen       |
| Which `daily_puzzles` columns a later genre fills or adds (section 7)          | When a second genre is chosen       |

## 14. Alternatives considered

- **Fly.io** (native Rust and tokio, from $2.19 a month): atrium works
  unchanged there. It is the fallback if Workers doesn't work out.
- **Workers KV for sessions and OAuth state:** the free plan allows only
  1,000 writes a day.
- **Generating daily puzzles in the Worker, or in the browser from a
  server-derived seed:** see 5.2.
- **Checking answers and giving hints on the server, so the browser never
  gets the solution** (tryhardpuzzles.com works this way): hints would have
  to run in the Worker within its 10 ms of CPU, and the solver is open
  source, so a determined player could still solve by machine. Leaving the
  solution out of the API response (5.4) stops the easy cheat for much less.
- **Other rules for plays with hints or checks** (6.3, 6.5, 6.6, considered
  on 2026-12-18):
  - Ranking plays with checks but not hints: Check could then confirm guesses
    one by one, which on a 4×4 board is faster than solving.
  - Adding time for each hint or check, and ranking everyone: the time shown
    would differ from the clock, and nothing fixes how much to add. Puzzmo
    added 30 seconds for each hint, and dropped it because players disliked
    the penalty.
  - Ranking everyone, with marks for help: pressing Hint and Apply over and
    over would top the leaderboard.
  - Asking the player to confirm before the first Check or Hint of a play
    that can still be ranked: the owner turned it down, since it slows down
    every player who wants help. Hiding the buttons protects the players who
    want to stay ranked instead.
  - Counting only the hints the engine returns, and a press of Hint that
    finds a wrong entry as a check alone: the help level would be a little
    finer, but the counts would no longer match the buttons the player
    pressed, and the page would have to wrap the engine to count them.
  - Recording each Start on the server, so that a play's timer runs from its
    first Start on any device: it costs a write for every Start, and a second
    browser gets around it all the same.
- **A page a month for the archive, such as `/skyscrapers/archive/2026-12`**
  (section 3, considered on 2026-12-21): each month would have a link of its
  own, like a calendar. But the newest days would split across two pages
  at the turn of a month, and a month of three puzzles a day is about 90
  links on a phone's screen.
- **The language in the path, such as `/ja/skyscrapers/…`** (section 3,
  considered on 2026-12-21): Google recommends a URL for each language, so
  that each is indexed. But a shared link would carry the sharer's language
  to every reader, and every page would need a path for each language.
  Japanese URLs can still come later, for the few pages that searches matter
  for.
- **An i18n library, such as i18next or FormatJS** (section 3, considered on
  2026-12-21): such a library brings plural rules, message formats and tools
  for translators, which two languages and a few hundred texts don't need.
  The dictionaries' types already catch a missing text, and the player
  package would make every host set the library up.
- **Other ways to show or hide players** (6.7, considered on 2026-12-21):
  - Showing names from the start, with a line on the login page saying so
    and the switch in `/settings` to hide them: it needs no question and
    puts more names on leaderboards, but some players would appear without
    noticing, and those who logged in before the line appeared would still
    have to be asked. The owner chose to ask first (6.7).
  - Keeping names hidden and offering the switch only in `/settings`: the
    least to build, but few names would ever show.
  - A third choice that takes a player's plays off the leaderboard: an
    anonymous entry already tells nothing about its player, and a list
    without some plays would skip rank numbers, or rank each viewer
    differently.
  - Nicknames: a player could pick their name, but nicknames need rules
    against offensive names and impersonation, and a way to report them. A
    Bluesky handle is already public, unique and verified.
  - A page for a player who hides their name, under some other id: it would
    tie their plays together from day to day, which hiding the name is meant
    to prevent.
  - A player's page at their name, `/players/alice.bsky.social`, or
    `/@alice.bsky.social` as Mastodon has it: readable, but a handle can
    change or pass to another account, and logins added later have other
    kinds of names, or none. The public id the owner suggested stays put
    through all of that (6.7). A DID would stay put too, but nobody can read
    it, and only Bluesky players have one.
  - Leaderboards of the players one follows on Bluesky, the way Puzzmo moved
    from friend requests to follows in 2026: follows are public, so the site
    could read them, but friends are out of v1 (section 2).
  - The settings on `/me`: one page fewer, but `/me` is the player's
    records, and a visitor who hasn't played has settings too.
- **Keeping records only in each player's PDS** (considered with the owner on
  2026-12-14): the player would own their records, and a Rizume lexicon is
  appealing. But keeping anything would then need a Bluesky account, which
  few players have yet, and logins from other providers would have nowhere
  to keep records. The PDS stays an optional extra (4.2).
- **A sessions table instead of a signed cookie:** costs a D1 read on every
  request, and nothing in v1 needs server-side revocation.
- **A public OAuth client:** it would need no key management, but a backend
  should be a confidential client, and this project wants to exercise atrium's
  keyset support.

## 15. References

- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Static assets configuration: https://developers.cloudflare.com/workers/static-assets/binding/
- Static assets billing: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- D1 indexes and rows read: https://developers.cloudflare.com/d1/best-practices/use-indexes/
- KV pricing: https://developers.cloudflare.com/kv/platform/pricing/
- atrium: https://github.com/atrium-rs/atrium
- skyscrapers: https://github.com/sugyan/skyscrapers
- NYT Crossword help (Check, Reveal and streaks): https://thenewyorktimeshelpcenter.helpjuice.com/360052406391-The-New-York-Times-Crossword-Puzzle
- Puzzmo, "Hints v2: Moving from a time penalty to a cooldown period": https://blog-puzzmo-com-staging.vercel.app/posts/2024/07/22/hints-v2
- Puzzmo, "Follows Not Friends": https://blog.puzzmo.com/posts/2026/02/06/follows-not-friends
- EDPB, data protection by design and by default (GDPR Article 25), at a glance: https://www.edpb.europa.eu/system/files/2026-11/edpb-guidelines-at-a-glance-gdpr-data-protection-design-default_en.pdf
- Google, managing multi-regional and multilingual sites: https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- Google, locale-adaptive pages: https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages
