# Rizume — Design

Started on 2026-11-28. Each decision names the day the owner made it; the rest
of this document's history is in `git log -p docs/design.md` and the pull
requests.

Labels used below:

- **Decided:** fixed by the owner. Change only with the owner's agreement.
- **Proposed:** this document's recommendation. An issue or PR may change it;
  update this document when it does.
- **Open:** to be decided later, usually in the phase named next to it.
  Section 13 lists when to decide each one.

A section's heading also says whether it is built, and in which phase
(section 12), or which phase will build it. Once something is built, the code,
the migrations and their tests are the reference for its details, and this
document keeps the rules and the reasons for them.

## 1. Summary

Rizume is a daily logic puzzle site. Its name is the Japanese 理詰め, "by pure
logic". Every player gets the same puzzles each day, then compares times and
watches replays. The genres are Skyscrapers, Zebra Loop, Guchopa 2 and Guchopa 3,
each with three puzzles a day, one per tier.

Everything runs on Cloudflare's free plan. One Rust Worker handles the API and
Bluesky login (through atrium-oauth), D1 stores all data, and the React
frontend is served as the Worker's static assets. A native Rust CLI in GitHub
Actions generates puzzles a few days ahead; the Worker never generates or
solves puzzles. In the browser, each genre's own player and engine
(WebAssembly) handle play, hints and free play.

## 2. Goals and scope

**Decided**

- The site is called Rizume (2026-12-06), and its domain is `rizume.app`
  (2026-12-30).
- Skyscrapers is the first genre. It may also grow through variant rules
  (special cells, non-square boards). (2026-12-05)
- Two more puzzles that the owner is making come next,
  [guchopa](https://github.com/sugyan/guchopa) and
  [Zebra Loop](https://github.com/sugyan/zebra-loop), each as far as its
  engine and player are ready (2026-12-22). Both are built.
- guchopa's two games are puzzles of their own, Guchopa 2 with two hands and
  Guchopa 3 with three (2026-12-27; 3.2).
- Three daily puzzles of each genre, one per tier. For a given date, genre
  and tier, every player gets the same puzzle. Difficulty comes mainly from
  the techniques a puzzle needs, as the genre's solver rates it:

  | Tier         | Skyscrapers      | Zebra Loop (2026-12-23) | Guchopa 2 (2026-12-22) | Guchopa 3 (2026-12-28) |
  | ------------ | ---------------- | ----------------------- | ---------------------- | ---------------------- |
  | beginner     | 4×4, Easy–Medium | 6×6, Easy               | 6×6, Easy              | 9×9, Easy              |
  | intermediate | 5×5, Hard        | 8×8, Hard               | 6×6, Hard              | 9×9, Medium            |
  | advanced     | 6×6, Expert      | 8×8 or 9×9, Expert      | 8×8, Expert            | 9×9, Expert            |

  Zebra Loop's advanced board is 9×9 every fourth day. Guchopa 3's boards are all
  9×9, since on 6×6 its rule against three in a row means nothing. Section 14 has
  the boards that some tiers had at first.
- Skyscrapers free play for 7×7 and 8×8.
- Players can see other players' times.
- Moves are recorded so a solve can be replayed later.
- Anti-cheat is minimal. Some cheating is acceptable; growing the number of
  daily players comes first.
- Everything can be played without an account. Logging in keeps more, such
  as records that follow the player to another device (4.2). (2026-12-14)
- The site is in English and Japanese (2026-12-21). Section 3.5 says how a
  visitor's language is chosen.
- Not in v1: play-data analysis and variant rules. Move logs are still stored
  from day one, because replays need them and future analysis can reuse them.

**Proposed**, built in Phase 2: every daily puzzle and every play belongs to a
genre, named by a genre id (3.2). The genre is part of a daily puzzle's key in
D1 (`date, genre, tier`), of every API request and response that names a
puzzle, and of page URLs, because adding it later would mean rebuilding tables
and changing links that have already been shared. Nothing else is generic: each
genre has pages of its own, around its own player and engine, and genres share
plain functions and components where two of them need the same. There is no
plugin system, genre trait or registry.

**Not in v1** (Proposed): friends and groups, ratings, native apps, and
languages other than English and Japanese.

## 3. Architecture

### 3.1 Parts and routing (built in Phase 0)

```
                 static assets (free, never invoke the Worker)
 Browser ─────────────────────────────────────────────► web/dist
   │  players + engines (wasm), timer, move recording
   │
   │  /api/*, /oauth/*
   ▼
 Worker (Rust, workers-rs) ──► D1: users, logins, puzzles and plays (section 7)
   │                       ──► Secrets: OAuth private JWK, session key
   └──────────────────────────► Bluesky: authorization server, PLC directory, DoH

 GitHub Actions (daily) ── daily-gen (native Rust) ──► D1: daily puzzles, 7 days ahead;
                                                           free play's, checked (3.4)
```

| Part                       | Runs on                          | Responsibility                                                                                 |
| -------------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------- |
| Frontend (`web/`)          | Browser                          | Play UI (each genre's player), hints and checks (its engine's wasm), timer, move recording, replays, new puzzles for free play |
| daily-server (`crates/server`) | Cloudflare Workers           | Sessions, Bluesky login, serving daily puzzles on or after their date and those of free play, storing plays, leaderboard and replay API |
| daily-core (`crates/core`) | Inside the Worker; native tests  | Pure logic: cookie signing, login rules, day boundary, play validation, free play's limits, ranks, streaks |
| daily-gen (`crates/gen`)   | GitHub Actions                   | Generating and selecting daily puzzles, checking those of free play, emitting SQL              |
| D1                         | Cloudflare                       | All persistent data                                                                            |

Routing (Proposed): `wrangler.toml` serves `web/dist` with
`not_found_handling = "single-page-application"` and
`run_worker_first = ["/api/*", "/oauth/*"]`. Every other path is a static
asset, which is free, unlimited and never invokes the Worker. The fallback
serves every page, so pages need no Worker route: `web/src/routes.ts` maps
paths to pages in the browser.

### 3.2 Genres and names

Genres (Proposed, built in Phase 2): a genre id is the genre's generic name as
a lowercase slug (`[a-z0-9-]+`), never a product or brand name. It is
permanent once it appears in a stored row or a URL; the genre's display name
is UI text and can change. The genres are `skyscrapers`, `zebra-loop`,
`guchopa-2` and `guchopa-3`, which is also their order on the site (owner,
2026-12-27). All but the first are the owner's own puzzles, so the names the
owner gave them are their generic names.
All genres share one origin, one Worker, one D1 database, one session cookie
and one OAuth client: a genre is a value in the data and a segment in URLs,
never a subdomain or a separate deployment.

Where a genre's code lives: its engine has a repository of its own, and what an
engine has to offer is in [engine-spec.md](engine-spec.md). **Decided (owner,
2026-12-27):** the players are in this repository, in
[`web/players/`](../web/players/README.md). Nearly all that the site needed of
the genres was about their players, and here a change to all of them is one
pull request (section 14). This repository publishes the players as a package,
with which each engine's repository can have a simple demo page. Nothing else
there depends on Rizume.

Variants (Proposed): a variant of a genre's rules, such as Skyscrapers with
special cells (section 2), stays under the genre's id when the genre's own
player can play it. A daily variant is then a tier of its own, and free play
names the variant in its query string. A variant that needs a player of its
own gets a genre id of its own, and so does one that is solved in another way.
**Decided (owner, 2026-12-27):** guchopa's game of three hands is such a one. It
has other signs, notes and techniques than the game of two, so its times and
records are apart, although guchopa's engine and player serve both
(`web/src/guchopa.ts`). Their ids are `guchopa-2` and `guchopa-3`. The game of
two hands was `guchopa` at first. It got its new id before the launch:
migration 0012 renamed the stored rows, and each path under `/guchopa` leads to
the same one under `/guchopa-2`.

Names: **Decided (owner, 2026-12-30):** the site's origin is
`https://rizume.app`, and the OAuth client id is built from it (4.3). The Worker
is `rizume` (owner, 2026-12-08), so it also answers at
`https://rizume.sugyan.workers.dev`, where the site was before it had a domain.
Each page there leads to the same one at the origin (`movedTo` in
`web/src/routes.ts`). Names that players never see stay brand-neutral and don't
follow the site's name (Proposed): the D1 database and the root npm package are
`daily-puzzles`, and the session cookie is `session`.

Reserved names (Proposed): a genre id must not equal another top-level path:
`admin`, `api`, `assets`, `cards`, `login`, `me`, `oauth`, `players`,
`privacy`, `settings` and `terms` today. A page the site adds later takes a name
no genre has. A genre id is never two letters long, since two-letter top-level
paths stay free for languages (3.5). No fixed path directly under a genre, such
as `free` or `archive`, may look like a date.

### 3.3 Pages

**Decided (owner, 2026-12-08):** `/` is the site's top page, and Skyscrapers
is served at `/skyscrapers`, since more genres are planned. The top page
introduces the site and links to each genre. It also lists today's puzzles of
every genre with the visitor's results and streak (Proposed, built), so that
however many genres there are, a player finds the day's puzzles in one place.

**Decided (owner, 2026-12-24):** that list is a stamp card
(`web/src/home/TodayPuzzles.tsx`), with a row for each genre and a column for
each tier. Each puzzle has a round place on it, with Play inside. Once the
visitor has solved the puzzle, the site's stamp (6.3) is there instead, with
their time below. A tier's name shows once, above its column, and the whole day
fits on a phone's screen. The card leaves out the puzzles' difficulties, since
a tier nearly settles them (section 2), and two scales side by side are hard to
read. The pages of a day and of each puzzle show them.

Rules for page URLs (Proposed):

- Pages that belong to a genre live under its id, so links that have been
  shared keep working as genres are added.
- The path names the page. The query string carries only what the page shows
  inside it, such as a new puzzle of free play.
- The URL never names a language: a link shows each reader the page in their
  own language (3.5).
- A link to a puzzle shows the same puzzle for as long as the site exists,
  because the stored puzzle is canonical (3.4, 5.2). Only the `?seed=` link of a
  new puzzle in free play can lead to another one, after a change to its engine.
- Share texts link to a dated page, such as `/skyscrapers/{date}/{tier}`,
  never to today's page, whose puzzles change every day.
- A path that may have been shared keeps working. A page that moves leaves a
  redirect in `web/src/routes.ts`.

| Path                                          | Page                                                                            | Phase |
| --------------------------------------------- | ------------------------------------------------------------------------------- | ----- |
| `/`                                           | Top page: what the site is, and today's puzzles of every genre (above)          | 0     |
| `/{genre}`                                    | Today's puzzles of a genre                                                      | 2     |
| `/{genre}/{date}`                             | One day's puzzles, the player's results, and links to the day before and after  | 2, 4  |
| `/{genre}/{date}/{tier}`                      | One daily puzzle: play it, then see the result, the leaderboard and replays     | 2–4   |
| `/{genre}/{date}/{tier}/replays/{playId}`     | One play's replay                                                               | 4     |
| `/{genre}/archive`                            | Past days, played or not, 14 a page, newest first; `?to={date}` starts back     | 4     |
| `/skyscrapers/free`                           | Free play (3.4): its form, or a new puzzle, which the query string names: `?n=7&seed=123&difficulty=hard` | 0     |
| `/zebra-loop/free`                            | The same: `?n=8&seed=123&difficulty=hard`                                       | –     |
| `/guchopa-2/free`, `/guchopa-3/free`          | The same: `?size=6&difficulty=hard&style=mixed&seed=123`                        | –     |
| `/{genre}/puzzles/{id}`                       | One puzzle of free play: play it, then see everyone's times (3.4)               | –     |
| `/login`                                      | Log in with Bluesky. A login that doesn't finish comes back here (4.3)          | 1     |
| `/me`                                         | The visitor's records (below), from `GET /api/me/records` and `GET /api/me/puzzles` | 3     |
| `/players/{id}`                               | A player's records, as others see them, if the player shows their name (6.7)    | 4     |
| `/settings`                                   | The visitor's settings, kept in the browser or with the account (below)         | 4     |
| `/admin`                                      | How many people come and play, for the owner only (6.8)                         | –     |
| `/privacy`, `/terms`                          | The privacy policy and the terms of use (3.6)                                   | 5     |

- `{date}` is `YYYY-MM-DD` in the site's day (5.3). A future date's page says
  that its puzzles aren't out yet; the API doesn't serve them (5.4).
- `/{genre}` puts today's dated path in the address bar, so a link copied from
  it stays on that day.
- The genres share these pages, and a puzzle's page takes its board from the
  genre's own player (`web/src/TimedPlay.tsx`).
- **Decided (owner, 2026-12-29):** free play recommends a beginner, an
  intermediate and an advanced puzzle, with the sizes and difficulties of the
  daily tiers (section 2). All others are behind a button, for those who look
  for them: also 4×4 in Guchopa 2 and 6×6 in Guchopa 3, where the rule against
  three in a row means nothing.
- **Decided (owner, 2026-12-18):** the player's records live at `/me`, outside
  any genre, since a streak spans genres. Every page's header links to it,
  beside the account, and a visitor who hasn't logged in has records too.

Records (Proposed, built): `/me` and a player's page (6.7) show the same two
things (`web/src/records/`), side by side on a wide screen.

- **What the plays add up to:** the puzzles solved, the streak and the longest
  one so far (6.4), as three numbers of one size. Below them, the puzzles
  solved, with a row for each genre, a column for each tier and one for free
  play (3.4).
- **The plays of daily puzzles, day by day,** on one card for each of the latest
  30 days with any. It is laid out like the top page's stamp card, with a row for
  each genre the player solved that day, so a day stays together however many
  genres there are. Each time leads to its puzzle.

`/me` also lists the puzzles that the visitor solved in free play, as the owner
suggested (2027-01-02). A switch puts the list in the place of the days. It goes
back to the first one, 30 at a time and the latest first, with a card for each of
the site's days on which the visitor solved some. Each puzzle leads to its page.
The list is for the visitor alone: a player's page doesn't have it (Proposed).

Past days (Proposed, built in Phase 4): any past day's puzzles are a few taps
away, whether or not the player played them.

- `/{genre}/archive` lists 14 days to a page, newest first, starting with
  today and leaving out any day without puzzles. Each day shows its puzzles,
  one per tier, with their size and difficulty, the visitor's time on those
  they solved, and links to each. A link at the bottom opens the next 14 days
  back, as long as older puzzles exist, at `?to={date}`: the newest day that
  page shows. A URL therefore names only dates whose puzzles are out, never
  tomorrow's, as `?before=` would for the page that ends with today. Every
  page but the newest links back to it.
- A day's page links to the nearest earlier and later days with puzzles of
  any genre, which the API names (5.4), so the page computes no dates. It
  links to the archive too, and so do the top page and `/me`.
- The archive reads the days from `GET /api/days` (5.4), and the visitor's
  plays of them from `GET /api/me/plays?from={date}&to={date}` (section 8).

Link cards (built; `web/link-cards/`): a link posted on Bluesky or elsewhere
shows a card with a picture of what it leads to.

- **Decided (owner, 2026-12-30):** the card of a daily puzzle has the genre, the
  tier and a half-solved board of that kind. It names no date, since the share
  text does (6.3). A genre's other pages have a card with the genre alone, and
  every other page has the site's.
- The board is no day's puzzle, so a stamp on it says SAMPLE: nobody should look
  for it behind the link. The words are in English (3.5).
- A card takes no Worker request. The build makes a copy of `index.html` for
  each one, with its title and picture, and the static assets' `_redirects`
  serve the copy at the paths of its pages.
- The description is the same on every card. It says what the site is and names
  no genre (owner, 2026-12-30), so it stays true as genres are added.
- The pictures are in `web/public/cards/`. `npm run link-cards` draws them, with
  boards from the engines. A test holds the cards to the genres, the tiers and
  their sizes, and the build fails where a picture is missing.

Settings (Proposed): one page, `/settings`, holds every setting a player has,
so there is one place to look. Every page's header links to it, beside
Records, with a gear on a phone, and Log out is there, which leaves the header
room. The page is built, with Language, Appearance, How others see you, Who can
watch your replays and Log out; each other setting comes with what it changes.

| Setting                                            | Kept                       | Also changed on                                   |
| -------------------------------------------------- | -------------------------- | ------------------------------------------------- |
| How others see you, after logging in (6.7; built)  | With the account (`users`) | The result of a ranked play, until chosen (6.7)   |
| Who can watch your replays (6.7; built)            | With the account (`users`) | The result of a play, until chosen (6.7)          |
| Hide Check and Hint on daily puzzles (6.5)         | In the browser             | Each daily puzzle's page                          |
| Language (3.5; built)                              | In the browser             | Every page's header                               |
| Appearance: light, dark or the system's (built)    | In the browser             | –                                                 |

- A setting that changes what others see is kept with the account, so it
  holds on every device. One that changes only what this browser shows stays
  in the browser. `/settings` and the switches elsewhere read and write the
  same values.
- A visitor who hasn't logged in gets the page too, with the browser's
  settings, who can watch their replays, and a link to log in where their name
  would be.
- Appearance decides whether pages are dark (`web/src/appearance.ts`), the
  player's part included, and starts as the system's. It isn't called a
  theme, since that is a set of colors: the owner may offer a few to pick from
  later (2026-12-21), and each would come in light and dark.
- Later, the page takes the account's other actions: linking a second login
  (4.4), keeping records in the PDS (4.2), and deleting the account with its
  records, which the owner does by hand until then (3.6).

### 3.4 Puzzles of free play (Decided, owner, 2027-01-01; built)

Free play stores the puzzles that players solve, and gives each a page of its own
with everyone's times.

- **Players get each other's puzzles first.** For the size and the difficulty
  that a player picks, Play leads to a puzzle that somebody has solved and the
  player hasn't. The browser makes a new one if none is left, and if the player
  asks for a new one or types a seed. The result of a play offers the next puzzle
  in the same way.
- **A new puzzle is stored the moment it is solved,** together with the play. Its
  page is at `/{genre}/puzzles/{id}` from then on. The stored puzzle is
  canonical, as a daily one is, so this link never changes. A puzzle that nobody
  has solved has only its `?seed=` link (3.3).
- **Nobody can guess an id,** or tell from it how many puzzles there are. It is
  the first half of the SHA-256 hash of the genre and the puzzle, in the form of
  the site's other ids (Proposed). So a puzzle has one page, also when two
  players solve it from the same `?seed=` link.
- **Plays are timed,** with the start, the timer and the pauses of a daily puzzle
  (6.1), so that the times compare. The first completion stands, and nobody has
  to log in. Since there is no date, every play without help is ranked, whenever
  it was (6.3).
- **The puzzles count in the player's records** (3.3), in a column of their own
  and in the total, but not in the streak (6.4).
- **There are no replays.** The log of a play takes more room than a puzzle and
  its play together (section 11).

A new puzzle comes from a browser, and the Worker can't solve it in its 10 ms to
see whether it is a good one. The Daily puzzles workflow (5.2) does that within a
day: the puzzle has to have one solution, the stored one, and the engine rates
it. Only then does the site give it to other players. One that fails keeps its
page, but the site gives it to nobody. After a change to an engine, the workflow
rates that engine's puzzles again (Proposed).

Each day of the site (5.3) has a limit on what free play stores. Past it, every
puzzle can still be played, and the page says that the result isn't recorded.

| What                         | In a day          |
| ---------------------------- | ----------------- |
| New puzzles, of all players  | 500               |
| Plays of one player          | 100               |
| Plays of all players         | 5,000 (Proposed)  |

Without a login, a player can get around a limit of their own by deleting the
cookie, but not around those for all. If somebody abuses this, new puzzles can be
kept to players who have logged in.

### 3.5 Languages (built)

The site is in English and Japanese (Decided, section 2), and more languages
may follow. **Decided (owner, 2026-12-24):** a language is added in this
repository alone, the players' texts included, and it need not be complete: a
text that it lacks shows in English.

- The URL never names a language. A visitor sees the language they last
  picked, which the browser keeps (localStorage), or else the first of the
  browser's languages (`navigator.languages`) that the site offers, or else
  English (`web/src/i18n/language.ts`). The switch in every page's header
  changes it, and so does `/settings`. A shared link therefore opens in its
  reader's language, whoever shared it.
- Ids stay the same in every language. Genre, tier and difficulty ids in URLs
  and data, and the solver's technique ids, are English slugs. What a page
  shows for them comes from the dictionaries below (3.2).
- The texts are in `web/src/i18n/`. `texts.ts` gathers the English ones: the
  pages' own (`en.tsx`) and those that come with a genre's player. Their type
  is the shape of every other language, which has a folder, such as `ja/`,
  and may lack any of them (`translation.ts`). So a new language takes a
  folder and its entry in `language.ts`. A text with values in it is a
  function that builds the whole sentence, since another language may put a
  sentence's parts in another order. Pages get their own texts from
  `useText()`. A few hundred texts need no i18n library (section 14).
- **Decided (owner, 2026-12-21):** a puzzle's date shows as `YYYY-MM-DD`, as
  in its URL, in every language and without the weekday. A list such as
  `/me` reads more easily, every reader reads the date the same way, and it
  needs no translation.
- The page sets `<html lang>`, so that the browser picks Japanese glyphs for
  Japanese text and a screen reader the right voice.
- The API's error messages stay in English, for developers. A page says
  what went wrong in its own text, chosen by the error's `code`, and shows
  the API's message only as a detail, in parentheses.
- Share texts (6.3) are in the sharer's language. The link in them names no
  language, and its card (3.3) can't follow the reader's. So the card is in
  English, with its title and description, as the HTML of every page is.
- A page hands its player the texts to show, hints included, as its
  `messages` (`usePlayerText()`). **Decided (owner, 2026-12-24 and 26):** the
  translations of a player's texts are here with the site's own, and the player
  has only the English ones. A solver returns a hint as data, never as text, and
  the player builds the sentences from it, so a language needs no change in an
  engine either.
- **Decided (owner, 2026-12-30):** the tagline, "Daily puzzles, solved by pure
  logic.", stays in English in every language, as the site's name does.
- `docs/glossary-ja.md` lists the Japanese terms. **Decided (owner,
  2026-12-23 and 24):** the genres' names stay in Latin letters, and the
  difficulties are 簡単, 普通, 難しい, 激ムズ and 極限, from Easy to Master.
  None of them ends in 級, as the tiers 初級, 中級 and 上級 do, which a page
  shows right beside them. The tiers keep these names, and Beginner,
  Intermediate and Advanced in English (section 14). Clues, for one, aren't
  called ヒント, which would read as the Hint button.
- Search engines see the site in English only: Google indexes one language
  for each URL, and its crawler sends no `Accept-Language`. If searches in
  Japanese come to matter, a few pages, such as the top page and a genre's
  page, can get Japanese URLs under `/ja` with `hreflang` alternates, without
  changing a link that has been shared (section 13).
- A new text goes into the English dictionary, and into the Japanese one with
  it where its author has the words. Nothing waits for a translation.

### 3.6 Privacy policy and terms of use (built)

`/privacy` and `/terms` say in plain words what the site keeps about people and
what the rules are. Every page links to them at its end. So do the login page,
where logging in means agreeing to the terms, and the page on which Bluesky asks
to allow the login (4.3). What they say is Proposed, and no lawyer has read
them.

- The texts are in `web/src/i18n/policies.tsx` and in each language's folder, as
  plain HTML that `web/src/pages/Policy.tsx` styles and dates. A test holds
  every language to the same sections, lists and links.
- **They have to stay true.** A change to what the site stores, to who can see
  it, or to the services that the Worker or a visitor's browser contacts changes
  the policy, with its date, in the same pull request.
- Three of its numbers come from Cloudflare and not from the code: Workers Logs
  keep a request for 7 days, Web Analytics shows the last 6 months, and D1's
  backups (Time Travel) keep a deleted row for 7 days on the free plan and 30 on
  the paid one, so the policy says 30.
- What comes from others is under licenses that ask for a notice, such as the
  hands of guchopa's player. The site's build drops the comments that give it in
  the code, so the notices are in `web/public/third-party-notices.txt`, which the
  site serves and the terms link to. The players' package has the same file.
- **Decided (owner, 2026-12-30):** the site uses Cloudflare's Web Analytics (6.8).
  Nothing in this repository shows it: Cloudflare adds the script to the pages of
  `rizume.app` on their way to the browser. Its setting in the dashboard (Web
  Analytics, Manage site) leaves out visitors from the European Economic Area,
  the United Kingdom and Switzerland, whose rules on consent are strict. The
  policy says so too, so the two change together.
- **Decided (owner, 2026-12-28):** the pages name the operator as sugyan, with
  @sugyan.com on Bluesky and GitHub's Issues as the contacts
  (`web/src/contact.ts`). They give no real name and no email address.
- Whoever wants to see or delete their data has to ask, and the owner does it by
  hand until `/settings` can (3.3). A player who logged in writes from their
  Bluesky account, which shows that the records are theirs. Those of a browser
  without a login can't be told apart.
- The terms follow two rules of Japanese law. A limit on liability holds only if
  it says that it covers no more than ordinary negligence (Consumer Contract
  Act, Article 8). Players are bound by new terms without being asked only if
  the site announces them, and their first day, beforehand (Civil Code, Article
  548-4). Where the languages differ, the Japanese terms apply.

## 4. Identity and sessions

### 4.1 Session cookie (Proposed, built in Phase 1)

Every visitor gets an anonymous user id (`uid`, 128-bit random) without signing
up. All session state lives in one signed cookie, `session`, shared by every
genre. `daily_core::session` signs and verifies it:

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
cacheable. The `users` row is created lazily, at the first login or play. A
one-off visit leaves only a row in `visits`, and a crawler none (6.8).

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
  the player to another device.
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

### 4.3 Bluesky login (built in Phase 1)

**Decided:** atrium-oauth, running in the Worker.

**Proposed** details:

- Confidential client: `token_endpoint_auth_method = private_key_jwt` with
  ES256, `client_id = {PUBLIC_URL}/oauth/client-metadata.json`,
  `jwks_uri = {PUBLIC_URL}/oauth/jwks.json`, scope `atproto`. The metadata
  names the client "Rizume" in `client_name` and links the terms and the privacy
  policy (3.6) in `tos_uri` and `policy_uri`. atrium's metadata type lacks all
  three, so the Worker adds them to the JSON (section 10).
- The private key is the `OAUTH_PRIVATE_JWK` secret: a P-256 JWK with a `kid`
  (section 9). To rotate, publish the new key next to the old one in the JWKS,
  switch signing to it, then remove the old one.
- atrium wiring, in `crates/server/src/`: an `HttpClient` on `worker::Fetch`;
  handle resolution with `DohDnsTxtResolver` (Cloudflare DoH) plus HTTPS
  well-known, and DID resolution with `CommonDidResolver` (plc.directory); a
  `StateStore` backed by D1 (`oauth_states`); and atrium's
  `MemorySessionStore`, made anew for each request, so no token outlives its
  request (4.5). The D1 handle is wrapped in `SendWrapper`, because atrium
  requires `Send + Sync` even on wasm32.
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

With login, the Worker is about 2.6 MB uncompressed, 880 KiB gzipped (342 KiB
without it), far below the 64 MiB limit. CPU time is the tight limit: on the
live site, a login request took 53 ms of CPU, with 2.8 s of wall time, where
the free plan allows 10 ms (2026-12-17). A CPU profile of the same bundle in
local workerd shows where the time goes:

- P-256 arithmetic in wasm: about 10 ms per request, even on a warm isolate.
  `/oauth/login` does about six scalar multiplications. It generates the DPoP
  key, signs a client assertion and sends two DPoP proofs, since the
  authorization server asks for a nonce first and every request to it goes
  out twice. atrium-oauth derives the public key again for every proof, so a
  proof costs two. `/oauth/callback` does about five.
- Work done once per isolate: V8 compiles each WebAssembly function the first
  time it runs, and atrium-api compiles its regular expressions on first use.
  Locally, the first login on a new isolate took about three times the CPU of
  the next one, and even a first `/api/me` took more than 10 ms.

The Worker boxes each endpoint's future (`boxed` in `crates/server/src/lib.rs`),
so a new isolate compiles only the endpoint it serves. Locally, that halved the
CPU time of a first `/api/me`. It doesn't change login, whose cost is inside
atrium.

**Decided (owner, 2026-12-17):** rely for now on Cloudflare's limits page,
which says an isolate tolerates a Worker that runs over its CPU limit
infrequently, and terminates one that does so consistently, with error 1102.
Logins are rare next to other requests. The atrium changes in section 10 would
trim a login later, and Workers Paid would lift the limit.

### 4.4 Linking a login to a user (Proposed, built in Phases 1 and 3)

When a login finishes, the login (for Bluesky, its DID) and the browser's user
decide what happens (`daily_core::login::login`):

| The login...            | The browser's user... | Then                                                                          |
| ----------------------- | --------------------- | ----------------------------------------------------------------------------- |
| belongs to this user    | –                     | Nothing moves                                                                 |
| is new                  | has no login          | The login joins this user, who keeps their id and everything they played      |
| is new                  | has another login     | The login gets a new user, as if the player had logged out first             |
| belongs to another user | –                     | The browser becomes that user, for example after logging in on another device |

When the browser becomes another user, and the user it leaves never logged
in, the plays of the user it leaves move over, except where the other user
already has a play of the same puzzle; those are dropped with their logs, and so
is the row of the user it leaves. What that user chose about
their replays (6.7) moves too, unless the other user has chosen, and so do
their visits and starts (6.8). A user who had logged in keeps their plays. The
same move happens when two browsers log in with a new identity at once and the
other one stores it first (`plays::merge` in the Worker).

`identities.handle` is refreshed from the DID document at every login.

Linking a second provider to a user (4.2) will be an action of its own, taken
while logged in: under the rules above, logging in with an unknown login while
logged in starts a new user. How it works is Open until a second provider is
added.

### 4.5 Bluesky tokens (Proposed, built in Phase 1)

Don't keep them. v1 only needs to know who the player is, and with the
`atproto` scope alone a token can't read or write the account's data anyway.
atrium's callback writes the session (DPoP key and tokens) to its
`SessionStore`. The Worker hands it a `MemorySessionStore` made for the
request, so the tokens are gone when the response is sent, and the site holds
no Bluesky credentials. There is no `oauth_sessions` table. Keep tokens only
when a feature needs the Bluesky API, such as the PDS option (4.2) or posting
a result, and request the extra scopes then.

## 5. Daily puzzles

### 5.1 Tiers (built in Phase 2)

**Decided:** the tiers' sizes and difficulty bands (section 2).

**Proposed:** tiers belong to a genre. Each genre lists its own, and a tier id
means something only within its genre. A genre with a single daily puzzle still
names one tier. `crates/gen/tiers.toml` holds one TOML table per genre and tier
(`[skyscrapers.beginner]`), with its size and allowed difficulties. daily-gen
generates puzzles only for the genre and tier pairs listed there; the
database does not list them (section 7). When a tier allows several
difficulties, each day's puzzle gets one of them at random, so Skyscrapers'
beginner tier is Easy on some days and Medium on others.

A tier can have another size every few days, as Zebra Loop's advanced one has
with `every = { days = 4, n = 9 }`. The date alone settles which days those
are (`Tier::on` in `crates/gen/src/tiers.rs`), so every run of daily-gen
agrees about them.

**Open** (section 13):

- Whether the advanced tier may include Master puzzles, which need
  assume-and-find-a-contradiction techniques. Until that is decided, it
  allows Expert only, as the table in section 2 says.
- Filters that drop extreme puzzles within a tier, for example on the texture
  and bottleneck metrics in skyscrapers' `docs/logic-solver-analysis.md`.
  Within 5×5 Hard, the number of stalls varies from 1 to 8. Only Zebra Loop
  has a filter yet: how many steps of a puzzle need its hardest techniques
  stays in the band that its generator proposes for the size and difficulty.

### 5.2 Generation (Proposed, built in Phase 2)

- The daily-gen workflow (`.github/workflows/daily-gen.yml`) runs `daily-gen`
  every day at 03:17 UTC, after every deploy, and by hand. It makes sure
  puzzles exist for today and each of the next 7 days, and never changes
  existing rows. A date's puzzles are therefore stored a week before it
  begins. Today is in the range so that the first run, a run after a week of
  failures, and a tier added to `tiers.toml` fill the current day too.
- Each seed comes from the OS random number generator. The genre's engine
  makes the seed's puzzle, with the day's difficulty (5.1) as the target, by
  the same call as in the browser. daily-gen builds with `--locked`, so the
  engines' random number crates stay at the versions `Cargo.lock` pins, the
  ones each engine's own lockfile uses for the browser's WebAssembly. A stored
  seed therefore reproduces its puzzle in free play with the same generator
  version.
- Output is SQL (`INSERT OR IGNORE INTO daily_puzzles …`), applied with
  `wrangler d1 execute DB --remote --command …` using a Cloudflare API token
  from GitHub secrets. D1 runs the statements as one batch, in a single
  transaction. `--file` would go through D1's import, which makes the
  database unavailable while it runs.
- CI runs the same SQL against a local D1 with every migration applied, so a
  schema change that breaks it fails in the pull request.
- After that, the workflow checks the puzzles of free play that are due (3.4).
  `scripts/check-free-puzzles.sh` has wrangler read them and daily-gen rate them,
  at most 1,000 in a run. Its log doesn't say how many there are, since everyone
  can read it (6.8). CI runs it on the sample data.
- Secrecy: the workflow must not print puzzles, seeds or solutions, and must
  not upload them as artifacts. daily-gen writes the SQL to a file in the
  runner's temporary directory and prints only a count, and wrangler's JSON
  output for an `INSERT` holds only counts. Puzzles sit in D1 before their
  date; only the API's date check hides them.
- The stored puzzle is canonical. Generator changes never alter past or
  scheduled puzzles. `generator_rev` records the commit of the genre's engine
  that made each one; daily-gen reads it from the workspace `Cargo.toml`.
- So a change to `tiers.toml`, or to what an engine rates as a tier's
  difficulty, shows a week later. For it to show the next day, a migration
  deletes the stored puzzles of its tiers that aren't out yet, as 0009, 0013,
  0014 and 0015 do, and the run after the deploy makes new ones. If that deploy
  fails after its migrations, the workflow has to be run by hand.
- Native generation is quick: the whole week, 96 puzzles, takes about two
  seconds, so daily-gen makes it again on every run and lets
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

### 5.3 Day boundary (built in Phase 2)

**Decided (owner, 2026-12-10):** the site's day is the UTC day. A date's
puzzles come out at midnight UTC, which is 09:00 in Japan, and every site day
is 24 hours long.

`daily_core::Date` defines the site's day for both the API (what "today" is)
and daily-gen. `Date::at(now)` gives the date at a moment. `Date::at` and
`Date::starts_at` are the only code that knows where the boundary falls.

### 5.4 Serving (Proposed, built in Phase 2; past days in Phase 4)

- `GET /api/daily/{date}` returns 404 with the code `not_published` when
  `date` is after today, and 404 with `not_found` when it isn't a date
  written `YYYY-MM-DD`.
- `GET /api/daily` and `GET /api/daily/{date}` return
  `{ date, endsAt, previous, next, puzzles: [{ genre, tier, n, difficulty, puzzle }, …] }`.
  `puzzles` is a list, so another genre only adds entries. It is empty for a
  date with no stored puzzles. `endsAt` is when the date ends and the next
  date's puzzles come out, in epoch milliseconds: pages use it to count down
  to the next puzzles and to tell whether a date is still today, without
  computing the site's day themselves. It never changes for a date, so it
  doesn't stop a response from being cached.
- `previous` and `next` are the nearest dates before and after with stored
  puzzles, or null, so that a day's page can link to them (3.3). `next` is
  null for today, since a later date's puzzles are secret.
- `GET /api/days?to={date}` returns a page of the archive (3.3,
  `daily_core::archive`): the 14 days that end with `date`, or with today
  without `to`, newest first, leaving out days without puzzles.
  `{ days: [{ date, puzzles: [{ genre, tier, n, difficulty }, …] }, …], older }`
  lists every genre too, but not the puzzles themselves, which the archive
  doesn't show. `older` is the `to` of the next page: the latest date with
  puzzles before these 14 days, or null. No date after today is ever listed,
  whatever `to` says.
- Every query reads the primary key of `daily_puzzles`. A date's response
  reads that date's rows, as many as it has puzzles, and one row each for
  `previous` and `next`. A page of the archive reads about 168 rows, for twelve
  puzzles a day over 14 days, and one for `older`.
- **Decided (owner, 2026-12-11):** the response leaves out the solution, so
  reading it from the network response no longer gives the answer away.
  `<Player>` still needs the solution for completion, the Check button and
  hints, so the page gets it from the solver in the genre engine's WebAssembly
  (sugyan/skyscrapers#84, sugyan/guchopa#1), which takes a few milliseconds on
  the daily boards. This stops only the easiest cheat. The solution still sits
  in the page, where a few lines in the developer console can read it and enter
  it, and the solver is open source. Other anti-cheat work is separate (section
  13). The stored solution stays on the server, which checks plays against it
  (6.1).
- A puzzle never changes once it is published, so responses can be cached at
  the edge. Today's list can still grow on the day itself, when daily-gen
  fills a missing day or a newly added tier (5.2), so cache a response only
  briefly while it covers today, or while its `next` is still null. The site
  caches nothing at the edge yet. It can at `rizume.app`, since the Workers
  Cache API works on a custom domain.

## 6. Plays, leaderboard and replays

### 6.1 Recording a play (Proposed, built in Phase 3)

- The timer starts when the player presses Start and stops when the puzzle is
  complete. The page also tells the Worker about the start (6.8).
- **Decided (owner, 2026-12-23):** until Start, the puzzle shows behind a
  dialog that holds the Start button, too blurred to read. A player sees what
  is coming, and the timer still covers all of the solving. A glimpse of the
  puzzle before the blur would be fine. The colors of guchopa's given hands
  and Zebra Loop's black cells still show through it.
- **Decided (owner, 2026-12-17):** the timer pauses while the page is hidden
  or has lost focus, as tryhardpuzzles.com does, and the board can't be read
  while the timer is paused: it is blurred behind a dialog, as before Start.
  The log records when the timer pauses and resumes, so the rule can change
  later. The timer resumes by itself when the page is visible and focused
  again.
- Both dialogs cover the player and not the page (`web/src/CoveredBoard.tsx`;
  Proposed), so the page's links work without starting the timer, and so does
  the leaderboard for a player who solved the puzzle before.
- The frontend records every action that reaches the player's reducer, with its
  time, plus events outside the reducer: hint requests, pauses and resumes.
  Each genre's `<Player>` reports them through `onAction` and `onHintRequest`
  (sugyan/skyscrapers#89, sugyan/guchopa#1; Zebra Loop's from the start).
- `hintsUsed` counts presses of Hint, whether or not a hint came back.
  `checksUsed` counts the player's check actions: presses of Check, and the
  checks Hint runs when an entry is wrong. Reset doesn't lower either count.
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
    stored solution's JSON shape, and the Worker compares the two as parsed
    JSON values, so it needs no code per genre. This works only if each
    genre's solution has a single JSON form.
  - `timeMs` is at least a floor for the board: 100 ms a cell, so 1.6 s for
    4×4 and 6.4 s for 8×8. Even where one tap fills a cell, as in guchopa, no
    player is that fast.
  - `log` is at most 64 KiB of JSON.
  - One play per user, date, genre and tier; the first completion wins.
  - `official = 1` only when the play is submitted on the puzzle's date. Later
    plays (archive) are kept but not ranked. An official play is ranked only
    when it used no help (6.3).
- A visitor's first play creates their `users` row, logged in or not.
- A play of free play (3.4) is sent and checked in the same way, without a date
  or a log, to endpoints of its own (section 8).

### 6.2 Replay log format (Proposed, built in Phase 3)

- Versioned JSON: `{ "v": 1, "events": [[dt, code, ...args], ...] }`, where
  `dt` is the milliseconds on the play's timer since the previous event, or
  since Start for the first. The timer stops while the play is paused, so the
  events' `dt` add up to the play's time at its last event.
- Codes: every genre's log has `h` for a hint request, `p` and `r` for the
  timer's pauses and resumes, and `a` for an action, kept as the JSON of the
  player's `GameAction`. A genre's frequent actions have short codes of their
  own instead. `web/src/replay/log.ts`, and the file beside it named after the
  genre, list them all. Rare actions, such as a reset or a check, stay JSON,
  and so does an action that a player adds later without a code.
- A frequent action takes 10–15 bytes, and a tap in guchopa about 30, since it
  keeps its time for undo. A long stroke in Zebra Loop takes about 3 more for
  each cell. A script that solves Skyscrapers the way a person does, with
  candidates on most cells and a few mistakes, wrote about 0.9, 1.7 and 3.2 KB
  for 4×4, 5×5 and 6×6. The Daily puzzles workflow shows the real sizes
  (section 11). A log over 64 KiB keeps its first events and says
  `"truncated": true`, so that a very long play still counts.
- Playback (`web/src/replay/playback.ts`) feeds the actions, in order, through
  the `gameReducer` of the genre's player, starting from a new game of the
  puzzle. So a player's actions have to keep their meaning: a change to one
  upstream would change the replays of earlier plays.
- The Worker stores the log as opaque text and checks only its size, to save
  CPU. Playback therefore trusts nothing in it. A log that puts something on
  the board which the genre doesn't have, or that doesn't end with the puzzle
  solved, makes no replay, and the page says so.

### 6.3 Leaderboard and replays (Proposed, built in Phase 4)

- **Decided (owner, 2026-12-18):** only official plays that used no help
  (help level 0, 6.5) are ranked. A play with hints or checks keeps its time
  and its place in the streak (6.4). Section 14 records the other rules
  considered.
- Ranks stay in the background, as the owner suggested (2026-12-18). A play's
  result leads with its time, its help level (6.5) and the streak it keeps,
  and names no rank. Neither do the day page and `/me`.
- **Decided (owner, 2026-12-23):** the result opens in a dialog over the page
  (`web/src/ResultDialog.tsx`), with everyone's times and the day's next
  puzzle. It waits a moment, so that the player sees the finished board first,
  and closing it leads back to the board. A note above the board opens it
  again.
- **Decided (owner, 2026-12-30):** players can share their results as a short
  text with a link (`web/src/share-text.ts`): that of one puzzle, or those of a
  genre's whole day together. The result offers the first, and the second too
  once all of that day's puzzles are solved. The day's page offers the second.
  The text shows the help level's color (6.5) and, on the puzzle's own date, the
  streak. For a puzzle of free play, it has the size and the difficulty in place
  of the date and the tier. A phone opens its share sheet. Elsewhere the page
  shows the text, to copy or to post on X or Bluesky.
- The site celebrates a solved puzzle itself, in the same way for every genre,
  as the owner suggested (2026-12-23): a puzzle need not have a grid, and a new
  genre needs no celebration of its own. The players turn the finished board
  green, say so under their buttons and keep still. The boards of replays only
  turn green.
- The celebration is a stamp, which the owner liked best (2026-12-23), like the
  one that good work gets at school. It comes down on the finished board after a
  short pause, since right after the last move was too sudden (owner,
  2026-12-26). The result and the top page's card (3.3) have it too, and so does
  the top page's picture of solved boards. It is a round date stamp (日付印) with
  理, the puzzle's date and SOLVED (`web/src/Stamp.tsx`). 理 is written with a
  brush in 楷書, like the names on ready-made date stamps, which the owner chose
  (2026-12-24). Few people outside East Asia know the seal that signs a paper
  (判子) or can read 理, but the date and SOLVED say what the stamp means, and 理
  is a picture to them. For visitors whose system asks for less motion, it is
  there without coming down. In free play, it has today's date.
- The site's mark (`web/src/Logo.tsx`) is the same 理 on a square with round
  corners. A circle, like the stamp's, leaves 理 too small to read well in a
  browser's tab (owner, 2026-12-26).

The page of each daily puzzle, whatever its tier, shows everyone who solved
it, once the visitor has solved it too. At first that is a handful of
players, and the owner wants it not to feel lonely then (2026-12-21), so the
list has to read well even with one player on it:

- It leaves nobody out. The ranked plays come first, fastest first, with
  their ranks in small gray numbers. The plays with help and those from after
  the puzzle's date follow without a number, and say what they were.
- The player's usual time has a row among the ranked plays, so that even a
  player who is alone has a time to compare with: the median of their latest
  10 plays of the tier without help, once there are 3. Only plays on a board
  of the same size count, since a tier's size can change (5.1). It shows only
  when their play is ranked too.
- The texts never say how few there are. The first player reads "You're the
  first! Others will show up here."
- A player who shows their name has their Bluesky icon and handle (6.7).
  Everyone else has a mark, four buildings on a colored tile, which the play's
  id picks. Anonymous players then look like different people, and still
  can't be linked from one puzzle to the next. The visitor's own tile is
  vermilion.
- Before the visitor solves the puzzle, the Start dialog says how many have,
  with a few of their icons and marks. It leaves out their times, so that
  nobody starts in a hurry.
- A long list folds to its top and the rows around the player's own.
- A puzzle of free play (3.4) has the same list, without the usual time and the
  replays. Since it has no date, every play without help is ranked.

`GET /api/leaderboard/{genre}/{date}/{tier}` answers everyone alike, and the
page finds the visitor's play by its id. The Worker lists 100 plays at most,
from an index in the list's own order (section 7), and says whether there are
more. The page then says "100+", and adds the visitor's own play when the
list ends before it.

Later, with more players: how the times are distributed, with the player's
own marked, and their percentile, once a puzzle has about 20 ranked plays,
since neither says much before that. Past 100 plays, how many there are, and
the rank of a play that the list leaves out.

A replay plays the moves of one play back on the genre's own board, at
`/{genre}/{date}/{tier}/replays/{playId}` (`web/src/DailyReplay.tsx`):

- **Decided (owner, 2026-12-23):** a player can watch others' replays of a
  puzzle as soon as they have solved it, and everyone else once its day is
  over. A replay gives nothing away to someone who has solved the puzzle, and
  that is when they want to compare.
- **Decided (owner, 2026-12-23):** each player says whether others can watch
  their replays at all (6.7). They can always watch their own.
- A play that has a replay to watch links to it from the leaderboard, from
  `/me` and from the player's page.
- The board shows what the player saw, with their notes, wrong entries and what
  Check marked. A slider has a mark for each move, hint and check, and buttons
  go from move to move.
- Nobody has to watch a player think: long waits pass faster, while the clock
  keeps showing the play's own time. A replay starts at the slowest speed that
  takes a minute at most.
- To a visitor who hasn't solved the puzzle, the page says that the replay
  shows the answer, and it waits until they press Play.
- What is no action of the game isn't in the log. So a number that Skyscrapers
  highlights or Zebra Loop splits by color doesn't show, and Zebra Loop's
  automatic crosses always do, though a player can switch them off.

### 6.4 Streaks (Proposed, built in Phase 3)

A streak counts consecutive days with at least one daily puzzle (any genre, any
tier) completed on its own date, with or without hints and checks (6.5).

**Decided (owner, 2026-12-23):** there is one streak for all genres. One for
each genre or tier would be too complex, and there is little call for it.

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
a row for each puzzle of those days, and the longest streak it can find is 401
days. `daily_core::play::streak` counts it.

The records (3.3) have no such floor. Their totals need every play anyway, so
the same query gives the streak and the longest one so far.

The day page and the top page show today's streak from
`GET /api/me/daily/{date}`, and mark each puzzle the player solved with its
time. A daily puzzle's page shows the streak that its play keeps.

**Decided (owner, 2026-12-17):** streaks started afresh from the plays on the
server in Phase 3. The streak the browser kept in localStorage before then
(`rizume.solves`) is no longer read.

### 6.5 Hints and checks (Proposed, Phase 4)

The player offers two kinds of help that use the solution: Check marks the
entries that differ from it, and Hint shows the logic solver's next step. A
play already counts how many times it used each (6.1), and only a play that
used neither is ranked (6.3).

Help is whatever the player asks for that only the solution can answer. What
the board and the rules alone tell is not help:

| In the player                       | Shows                                                              | Counts as                   |
| ----------------------------------- | ------------------------------------------------------------------ | --------------------------- |
| Check                               | Which entries are wrong                                            | A check                     |
| Hint                                | Where to look, then the next step, why, and the wrong notes there  | A hint, whatever comes back |
| Hint, when an entry is wrong        | Which entries are wrong, and no step before they are right         | A hint and a check          |
| Broken rules marked as one plays    | The cells, or the clue, where a rule is broken                     | Nothing                     |
| Automatic candidates                | In each empty cell, what the filled cells leave to it              | Nothing                     |
| A tap on a number in Zebra Loop     | How many of its crossings are at dark cells and how many at light  | Nothing                     |

The counts follow the buttons the player pressed, and `<Player>` shows each
beside its button during a play, so a play's result can name them as the
player remembers them.

A play's help level sums it up: 0 for no help, 1 for checks only, and 2 for
any hint, the three grades tryhardpuzzles.com gives its solves. Wherever a
play appears (its result, the day page, `/me`, share texts), its level shows
as a color: green, yellow or orange. The result and the share texts also name
the counts.

**Decided (owner, 2026-12-18):** Check and Hint ask for no confirmation, even
when a tap gives up the ranking, since a confirmation would slow down every
player who wants help. Instead, as the owner suggested, a player who wants to
stay ranked can hide them:

- A "Hide Check and Hint" switch on each daily puzzle's page, in the Start
  dialog and below the board. The browser keeps it (localStorage) for the
  daily puzzles after it. Free play always shows both.
- It is off by default, since beginners need hints most.
- It isn't a promise. A player who gets stuck can turn it off during a play,
  and help counts as usual from then on.
- Each genre's `<Player>` leaves both buttons out, and guchopa's their keys
  too, with `assist="none"` (sugyan/skyscrapers#92, sugyan/guchopa#1; Zebra
  Loop's from the start).

Help never breaks a streak (6.4). The NYT Crossword resets its streak when a
player uses Check or Reveal, but Rizume puts daily players first (section 2),
and a hint can keep a beginner's streak going.

Like `timeMs`, the counts are the browser's word, and a player can send
smaller ones; anti-cheat stays minimal (section 2). The log keeps every press
of Hint (`h`) and every `CHECK` (6.2), so the counts can be recomputed if
these rules change.

### 6.6 Playing a puzzle again (Proposed, Phase 4)

A player who has seen a puzzle knows part of its answer, so a time means the
most on the first try:

- **After completing it:** the first completion stands (6.1). The Start dialog
  says so and offers "Play again". The page shows that play's time, but the
  server keeps the earlier play. What gives a puzzle's answer away, such as
  other players' replays (6.3), appears only after the player has completed the
  puzzle or after its day ends.
- **After a reload, before completing it:** the play starts over, with an
  empty board and the timer at 0:00, though the player has seen the puzzle.
  **Decided (owner, 2026-12-21):** reloads need no more care than that
  (section 14).
- **In another browser or a private window:** that browser is another
  anonymous player (4.4), who can solve the puzzle there first and then again
  here. So can a second account, and a play started on one device and
  finished on another starts its timer afresh. Nothing cheap stops these,
  and anti-cheat stays minimal (section 2). If such plays crowd the
  leaderboard, it could rank only logged-in players, and list the others
  without a number.

### 6.7 Names, icons, and who sees a player's records (Proposed, built in Phase 4)

Two settings, with two choices each, decide everything another player can see
of a player. One is about who they are, and the other about how they solved a
puzzle (Replays, below). The first:

| What others see                        | Name shown                                         | Name hidden, or not logged in |
| -------------------------------------- | -------------------------------------------------- | ----------------------------- |
| An entry on a leaderboard (6.3)        | The player's icon and handle on Bluesky, linking to their page | "Anonymous" and a mark, linking nowhere |
| A replay, if the player shows them (6.3) | The icon and handle, linking to their page       | "Anonymous" and the same mark |
| The player's page, `/players/{id}`     | Their records, without the list of free play (3.3) | No page                       |
| Ranks (6.3)                            | Counted                                            | Counted                       |

- **A name is a Bluesky handle** in v1, never text typed on Rizume. A player
  without a verified handle has no name to show. Logins added later follow
  the same rule (Other logins, below).
- **The icon goes with the name.** The owner suggested icons (2026-12-22). An
  icon tells who a player is as much as a name does, so one setting covers
  both.
- **Logging in is what gives a player a name.** A visitor who hasn't logged
  in appears as Anonymous, as a player who hides their name does. The result
  of their ranked play says that logging in lets them show their name.
- **Hiding the name hides who played, not the play.** An anonymous entry
  tells how fast a play was and nothing about its player, so every ranked
  play stays on the leaderboard and in the ranks, whatever its player chose.
  No third choice takes a player's plays off the leaderboard (section 14).
- **The setting covers every play, past and future.** Pages read it when they
  show a play, so hiding the name hides it on old leaderboards too.
- **A player always sees all of their own records,** at `/me`. On a
  leaderboard their entry says "You", and a line below the list says how
  others see them.

**Decided (owner, 2026-12-21):** a player's name is hidden until they
choose. A logged-in player who hasn't chosen is asked on the result of their
next ranked play. Either answer is kept, and the question doesn't come back;
`/settings` changes it at any time (3.3). Why:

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

Section 14 records the other choices the owner was offered. The question
reads "How should others see you?", and its two answers look just as others
would see the player: their icon and handle, or a mark and "Anonymous".
`/settings` shows the same two.

**Replays.** **Decided (owner, 2026-12-23):** a second setting, like the one
for the name, says whether others can watch a player's replays (6.3). How it
works follows the first (Proposed):

- Only the player can watch their replays until they choose. A replay shows
  every wrong turn, and one that was shown by mistake can't be taken back.
- The question, "Who can watch your replays?", comes on the result of a play,
  after the one about the name, and on the page of the player's own replay.
  `/settings` changes the answer at any time, for past plays too.
- It has nothing to do with the name. A player can show how they solved a
  puzzle and stay Anonymous, so a visitor who hasn't logged in is asked too.
- A replay that its player keeps to themselves looks like one that doesn't
  exist.
- Whoever can watch a replay gets the log as it is stored. It also tells how
  long each pause was, which the page doesn't show.

Icons and handles come from Bluesky when a page shows them. The Worker names a
player by the DID of their login, and the page looks up its profile
(`web/src/bluesky.ts`):

- Bluesky's API gives profiles to anyone, so login asks for no more than it
  did (4.3), and the site keeps no icon. A page shows the icon and handle that
  the account has now. While Bluesky doesn't answer, it shows the handle
  verified at the last login, and a mark.
- The page looks up DIDs and not handles, because a handle can pass to
  another account, whose owner never agreed to appear here.
- As we read Bluesky's terms, the rights to an icon stay with its owner, who
  licenses it to Bluesky and to no other site. Rizume needs the player's own
  permission, which is what the setting asks for.
- An account with any label keeps its mark. Its owner may ask apps not to show
  it to people who aren't logged in (`!no-unauthenticated`), which `/settings`
  then explains, or Bluesky's moderators may have marked the icon as adult.
- Visitors' browsers therefore send requests to Bluesky, without saying which
  page they come from. The privacy policy tells them (3.6).

The player's page, `/players/{id}`, is `/me` as others see it: the player's
icon and name, a link to their Bluesky profile, and their records (3.3), each
play with its time and help level (6.5). Names on leaderboards and replays link
to it. `/me` links to it while the player's name is shown, and otherwise says
that others see Anonymous.

- It adds little to what leaderboards show under the player's name: streaks
  and totals, which their plays tell anyway. It leaves out when each play was
  submitted, which would tell others when the player is up.
- It asks search engines not to list it (`noindex`). Players show who they are
  to each other, and a search for someone's handle shouldn't bring up their
  times.

The page's `{id}` is the player's public id, `users.public_id`, as the owner
suggested (2026-12-21): a random 128-bit id like the site's other ids, issued
when the player first chooses and kept from then on. It is never the user id,
which the session cookie carries. A handle can change or pass to another
account, and logins added later have other kinds of names, or none (Other
logins, below); the public id stays the same through all of that, so a link to
a player's page keeps working.

Anonymity holds across puzzles. Public responses carry no user id, and a
player's public id and DID only while they show their name, whose handle leads
to the DID anyway. An entry of a player who hides their name carries only its
play's id, which is random and different for every play, so their entries can't
be linked from one puzzle to the next, and their page answers as one never
issued does (section 8).

Other logins: when Google or GitHub logins arrive (4.2), a name and an icon
still come only from a login whose provider shows them in public and vouches
that they are the player's:

| Login   | The name others see                                         | The icon                                    |
| ------- | ----------------------------------------------------------- | ------------------------------------------- |
| Bluesky | The handle, verified both ways (4.3)                        | The profile's, looked up by DID             |
| GitHub  | The login (username), with GitHub's mark                    | The account's, whose address has its number |
| Google  | None: it is often a real name, and the email is private     | None: it is often a face                    |

- A player with several logins that have names picks the one others see, in
  `/settings`. Until they pick, it is the first they linked.
- A player who logs in only with Google stays Anonymous, and isn't asked
  whether to show a name. `/settings` says that linking Bluesky or GitHub
  gives them one. Whether they get a name some other way, such as a nickname
  or one Rizume makes up, is Open (section 13).
- `identities.handle` holds each provider's public name, refreshed at each
  login: a GitHub login, or NULL for Google. How to catch a GitHub login that
  has passed to another account is settled when GitHub is added.
- Public responses name the provider beside the name (section 8), so a page
  shows each kind of name its own way, and a second provider needs no new
  shape.

Caching: leaderboards and players' pages are the same for everyone, so they
can be cached for about a minute if they come to read too many rows (section
11). A change of setting then reaches every page within that minute. A
player may show or hide their name later, so a past puzzle's leaderboard can't
be cached for good, as the puzzle itself is (5.4).

Not in v1: nicknames, friends and follows (section 2), and a setting for
each play or each page.

### 6.8 How many people come and play (built)

The owner wants to see how many people play and how much (2026-12-26).
`/admin` (`web/src/pages/Admin.tsx`) counts the people who solved a daily puzzle
today, in the last 7 days and in the last 30, and beside them those who opened
the site and those who started a puzzle. Two charts show each of the 30 days:
the people who solved a puzzle, with those who solved their first one apart,
and the visitors, with those who started none apart. Below them, the page says:

- on how many days people came back, since growing the number of daily players
  comes first (section 2);
- for each genre and tier, how often it was solved in the last week, in what
  time, and how often with a hint or a check, and how many of the puzzles
  started were solved;
- which sites the visitors of the last week came from, and how many of them
  solved a puzzle.

Only a visitor who logged in with an account in `ADMIN_DIDS` (section 9) gets
the numbers. For anyone else, there is no such page or endpoint. The page names
nobody.

What people solved comes from the plays that the site stores anyway, back to
the first one. **Decided (owner, 2026-12-27):** the site also records who opens
it, from where, and who starts a puzzle, since nobody can count that
afterwards.

- `visits` has a row for each visitor and day, with the host of the site whose
  link led to the day's first page. The rest of that address never leaves the
  browser. The page sends the visit three seconds after it opens, or as soon as
  the visitor leaves (`web/src/visits.ts`). The visit has to come after the
  page's first requests, because a new visitor's browser gets a `uid` from each
  of them and keeps the last (4.1).
- `starts` has a row for each daily puzzle that a visitor started, from the
  first time they pressed Start. One that they had solved before leaves none.
- Crawlers that name themselves, browsers that a program drives and browsers
  without cookies send nothing.
- Without a login, a person is a browser: whoever plays on a phone and on a
  computer counts twice, as in the plays.
- The pages that a visitor sees and the puzzles that they start in free play are
  not recorded, and neither is anything about their device.
- The page leaves out free play. What that stored on each day is in `free_days`
  (section 7).
- The privacy policy says what the site records (3.6).

The page reads the rows of its 30 days when the owner opens it, and never on
its own. At 1,000 players a day that is too much for the free plan (section
11). Past days hardly change, so they can then be counted once and stored.

This is not the analysis of play data that v1 leaves out (section 2): that one
would learn from the moves which puzzles are hard.

**Decided (owner, 2026-12-30):** for what the site doesn't record, the owner
looks at Cloudflare's Web Analytics: which pages are opened, from which
countries and on what kind of devices, and how fast they load. It uses no
cookies. It counts page views and visits but not people, misses the visitors
who block its script, and keeps only about a tenth of its data after 7 days, so
`/admin` stays the place to see how many people come and play.

## 7. Data model (D1)

The migrations in `migrations/` are the schema, with a comment on each table
and on the columns that need one. Never edit one that has been applied; add a
new one. Built so far:

| Table           | Key                                            | One row per                                                        | Migration |
| --------------- | ---------------------------------------------- | ------------------------------------------------------------------ | --------- |
| `daily_puzzles` | `date, genre, tier`                            | Daily puzzle, with its solution, seed and `generator_rev` (5.2)    | 0002      |
| `users`         | `id`, the session's `uid`; `public_id` too     | Player who logged in or submitted a play (4.1), and whether they show their name and their replays (6.7) | 0003, 0006, 0007 |
| `identities`    | `provider, subject`; `user_id, provider` too   | Login: for Bluesky, a DID, and the handle verified at its last login | 0003      |
| `oauth_states`  | `key`                                          | Login in progress, for at most 10 minutes (atrium's `StateStore`)  | 0003      |
| `plays`         | `id`; `user_id, date, genre, tier` too         | A player's first completion of a daily puzzle (6.1)                | 0004, 0005, 0008, 0010 |
| `play_logs`     | `play_id`                                      | Replay log of a play (6.2), apart so ranking queries never read it | 0004      |
| `visits`        | `user_id, date`                                | Visitor and day on which they opened the site, with where they came from (6.8) | 0011      |
| `starts`        | `user_id, date, genre, tier`                   | Daily puzzle that a visitor started, solved or not (6.8)           | 0011      |
| `free_puzzles`  | `id`                                           | Puzzle of free play that somebody has solved, with its solution, and the commit of the engine that last checked it (3.4) | 0016 |
| `free_plays`    | `user_id, puzzle_id`                           | A player's first completion of such a puzzle                       | 0016      |
| `free_totals`   | `user_id, genre`                               | How many of them a player has solved in a genre                    | 0016      |
| `free_days`     | `date`                                         | How many puzzles and plays free play stored on a day               | 0016      |

Why it looks this way:

- A login is a row in `identities`, not a column of `users`, so another
  provider adds rows and changes no table. The unique index `identities_user`
  lets `/api/me` read a user's logins from an index, and keeps a user to one
  login per provider. There is no `oauth_sessions` table, because the site
  keeps no tokens (4.5).
- `genre` and `tier` have no CHECK constraint, because D1 can change a CHECK
  only by rebuilding the table. daily-gen is the only writer of
  `daily_puzzles` and writes only the genre and tier pairs listed in
  `tiers.toml` (5.1); the foreign key from `plays` rejects any other pair.
- `genre` comes after `date` in the primary key of `daily_puzzles` and in the
  `UNIQUE` key of `plays`, so a day's puzzles are one range of the primary
  key, and a player's history and streak are still read from the `UNIQUE`
  index in date order.
- `puzzle` and `solution` hold JSON in the genre engine's own shape, and the
  row's `genre` says which. They are the `puzzle` and `solution` that the
  engine's generator returns in the browser, so the frontend can hand an API
  entry (5.4) to the genre's player as it hands over a generated puzzle.
- SQLite works out `plays.help`, the help level (6.5), from the counts of
  hints and checks, so it can't disagree with them. The index
  `plays_ranking` holds a puzzle's plays in the order its leaderboard lists
  them (6.3), and `plays_created` holds all plays in the order they were stored,
  so the owner's page reads only the latest (6.8).
- `visits` and `starts` have such an index as well. The statements that put each
  person's days together name it (`INDEXED BY`): left to itself, SQLite reads
  the whole table in the order of the users, to save itself the sorting.
- `visits` and `starts` don't refer to `users`, where a visitor has no row
  before their first login or play (4.1).
- `plays.n` repeats the board size of the play's puzzle, which the usual time
  needs (6.3). Joining `daily_puzzles` for it would double the rows that a
  player's list of plays reads (section 11).
- Free play has tables of its own, because its puzzles have no date and no tier,
  which the keys of `plays` are made of.
- `free_totals` and `free_days` are counts that each play moves along. So the
  records (3.3) and the limits of a day (3.4) don't read a player's plays, of
  which there can be thousands.
- The index `free_plays_latest` has a player's plays in the order they were
  stored, so a page of their list (3.3) reads only what is on it.
- The index `free_puzzles_offered` has the checked puzzles of each kind by their
  ids. Those are spread evenly, so the first ones from a random id on are as good
  as drawn at random, and finding one doesn't read them all.
- `n`, `difficulty`, `seed` and `generator_rev` describe a generated,
  solver-rated puzzle on a square board, as both genres have. Whether a later
  genre fills them or needs other columns is settled when that genre is chosen
  (section 13).

## 8. HTTP API (Proposed)

All of these endpoints are built.

| Method and path                              | Cookie  | Purpose                                                                         | Phase |
| -------------------------------------------- | ------- | ------------------------------------------------------------------------------- | ----- |
| `GET /api/health`                            | –       | Liveness check                                                                  | 0     |
| `GET /oauth/client-metadata.json`            | –       | OAuth client metadata                                                           | 1     |
| `GET /oauth/jwks.json`                       | –       | Public keys for `private_key_jwt`                                               | 1     |
| `GET /oauth/login`                           | yes     | Start login, bound to the browser's user (4.3)                                  | 1     |
| `GET /oauth/callback`                        | yes     | Finish login and link the account (4.4)                                         | 1     |
| `POST /oauth/logout`                         | yes     | Switch to a new anonymous user                                                  | 1     |
| `GET /api/me`                                | yes     | `{ uid, identities: [{ provider, subject, handle }], showName, publicId, showReplays }` | 1     |
| `GET /api/daily`                             | –       | Today's date and all of its puzzles, each with genre and tier (5.4)             | 2     |
| `GET /api/daily/{date}`                      | –       | The same for a past date; 404 for future dates                                  | 2     |
| `GET /api/days?to={date}`                    | –       | Up to 14 days with puzzles, newest first, without the puzzles themselves (5.4)  | 4     |
| `POST /api/plays`                            | yes     | Submit a completed play (6.1): `{ play, streak }`                               | 3     |
| `GET /api/me/plays`                          | yes     | My latest 100 plays, newest first, and my streak: `{ plays, streak }`           | 3     |
| `GET /api/me/plays?from={date}&to={date}`    | yes     | My plays of the dates from `from` to `to`, for the archive, and my streak       | 4     |
| `GET /api/me/records`                        | yes     | My records, for `/me`: `{ streak, longestStreak, totals, free, plays }`         | 4     |
| `GET /api/me/puzzles?before={time}`          | yes     | The puzzles of free play that I solved, for `/me`, 30 at a time: `{ puzzles, more }` | –     |
| `GET /api/me/daily/{date}`                   | yes     | My plays of that date's puzzles, and my streak: `{ date, plays, streak }`       | 3     |
| `GET /api/leaderboard/{genre}/{date}/{tier}` | –       | Everyone who solved a puzzle, up to 100 plays (6.3): `{ entries, more }`        | 4     |
| `GET /api/plays/{id}/replay`                 | yes     | A play and its move log, for those who can watch it (6.3): `{ play, player, mine, solved, log }` | 4     |
| `POST /api/me/settings`                      | yes     | Change a setting kept with the account: `{ showName }` or `{ showReplays }` (6.7) | 4     |
| `GET /api/players/{id}`                      | –       | A player's page: `{ player, showReplays }` and their records; 404 while they hide their name | 4     |
| `GET /api/puzzles/next?…`                    | yes     | A puzzle of free play that I haven't solved (3.4): `{ id }`, or null            | –     |
| `GET /api/puzzles/{id}`                      | yes     | A puzzle of free play, and my play of it or null                                | –     |
| `POST /api/puzzles`                          | yes     | Submit a completed play of a new puzzle, and the puzzle: `{ id, play }`         | –     |
| `POST /api/puzzles/{id}/plays`               | yes     | Submit a completed play of a stored puzzle: `{ id, play }`                      | –     |
| `GET /api/puzzles/{id}/leaderboard`          | –       | Everyone who solved it, as for a daily puzzle                                   | –     |
| `POST /api/visits`                           | yes     | Record that the visitor opened the site: `{ referrer }`, a host or null (6.8)   | –     |
| `POST /api/starts`                           | yes     | Record that the visitor started a puzzle: `{ date, genre, tier }` (6.8)         | –     |
| `GET /api/admin/stats`                       | yes     | How many people come and play, for the owner (6.8); 404 for anyone else         | –     |

`GET /api/me` lists the user's logins, oldest first. A visitor without a
login gets an empty list, and one whose cookie was just minted gets it
without a D1 read. The page shows the Bluesky handle, or the DID when the
handle didn't verify. `showName` and `showReplays` (6.7) are `true`, `false`,
or `null` while the player hasn't chosen, and `publicId`, the id of the
player's page, is `null` until they choose about their name.
`POST /api/me/settings` takes one setting at a time and answers with it as it
is from then on, `showName` with the `publicId`. A visitor without a login has
no name to show, and gets 403 (`login_required`) for that one.

A play in these responses is
`{ id, date, genre, tier, n, timeMs, hintsUsed, checksUsed, official, createdAt }`,
and `streak` is a number of days (6.4). `POST /api/plays` answers 201 with
the new play, or 200 with the visitor's earlier play of the same puzzle,
which stands. It refuses a play with 400 (`bad_request`), 404 (`not_found`,
`not_published`), 411 (`length_required`), 413 (`too_large`) or 422
(`wrong_solution`, `too_fast`). Like `/api/me`, the `GET` endpoints below it
answer a visitor whose cookie was just minted without reading D1. No cache
may store any of these responses.

With `from` and `to`, `GET /api/me/plays` reads the visitor's plays of those
dates, newest first, from the `UNIQUE` index of `plays`, as the streak does
(6.4). Only one of the two, or a value that isn't a date, gets 400
(`bad_request`), as such a `to` does from `GET /api/days`.

Records (3.3) are the same for the visitor and for other players. `totals` is
how many puzzles the player has solved, by genre and tier, and leaves out those
with none. `free` is the same for free play, by genre. `plays` are the plays of
the latest 30 days with any, newest first and without `createdAt`.

Paths that name one puzzle put the genre first, as page URLs do (3.3).

A replay's `play` leaves out `createdAt`. `mine` says that it is the visitor's
own, `solved` that the visitor has solved the puzzle, and `log` is the log as
the browser sent it (6.2). A visitor who still has to solve a puzzle of today
gets 403 (`not_solved`), and 404 (`not_found`) stands for a replay that its
player keeps to themselves as well as for none at all.

An entry of a leaderboard is a play as above, without its puzzle and
`createdAt`, and with its `rank`, or null for a play that isn't ranked.
`replay` says whether others can watch it, and `more` that the list ends
before the last play.

Public responses, those of the leaderboard, replays and players' pages, never
carry a user id, and name a player only while the player shows it (6.7). An
entry does so with `player`: `{ id, provider, subject, handle }`, or null for
Anonymous. `id` is their public id, and the rest is the login that names them,
as `GET /api/me` lists it, so another provider's names need no new shape.
`GET /api/players/{id}` answers 404 (`not_found`) alike for an id never issued
and for a player who hides their name.

`GET /api/puzzles/next` takes the kind of puzzle that the player picks: `genre`,
`n`, `style` in guchopa's genres, and `difficulty`, which is left out for any.
`not` is the id of the puzzle that they are leaving.

`GET /api/me/puzzles` lists puzzles as `GET /api/puzzles/{id}` has them, but
without their boards. `before` is the `createdAt` of the last play on the page
before, and `more` says that there is another page.

A play of free play is `{ id, timeMs, hintsUsed, checksUsed, createdAt }`. To
submit one takes `{ timeMs, hintsUsed, checksUsed, finalBoard }`, and for a new
puzzle also `{ genre, n, style, difficulty, puzzle }`, in at most 4 KiB. The answer
is as that of `POST /api/plays`, or 429 (`limit_reached`) once the site stores no
more that day.

`POST /api/visits` and `POST /api/starts` answer 204, whether or not they
stored anything: the first visit of a day and the first start of a puzzle stand,
and a puzzle that doesn't exist or isn't out yet leaves nothing. Only a body of
another shape gets 400 (`bad_request`).

The owner's numbers cover the days `from` to `to`, which is today.
`web/src/stats.ts` says what each of them counts.

## 9. Configuration (built in Phases 0 and 1)

| Name                                            | Kind              | Purpose                                                               |
| ----------------------------------------------- | ----------------- | --------------------------------------------------------------------- |
| `PUBLIC_URL`                                    | var               | Site origin, used for `client_id` and redirects                       |
| `OAUTH_CLIENT_MODE`                             | var               | `confidential` when deployed, `loopback` for `wrangler dev`           |
| `ADMIN_DIDS`                                    | var (optional)    | DIDs of the accounts that can open `/admin` (6.8), with spaces between them. Without it, nobody can |
| `OAUTH_PRIVATE_JWK`                             | secret            | ES256 private key as a JWK with `kid`                                 |
| `SESSION_SECRET`                                | secret            | HMAC key for the `session` cookie                                     |
| `SESSION_SECRET_PREVIOUS`                       | secret (optional) | Previous key, accepted during rotation                                |
| `DB`                                            | D1 binding        | The database, `daily-puzzles`; code and commands use the binding name |
| `ASSETS`                                        | assets binding    | `web/dist`                                                            |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | GitHub secrets    | Deploys, previews, migrations and daily-gen                           |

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

The domain, `rizume.app`, is in the owner's Cloudflare account and was
connected to the Worker once, in the dashboard (Workers & Pages, `rizume`,
Domains). `wrangler.toml` has no `routes` for it, so the deploy token needs no
permission on the domain, and a deploy leaves the connection as it is.

`wrangler.toml` names the database without a `database_id`: Wrangler looks it
up by name in the account it deploys to, so the repository holds no
account-specific ids. The deploy workflow creates the database on its first
run with the location hint `apac` (Asia Pacific), near the first players. A D1
database can't move after it is created.

### 9.1 Previews of pull requests (built)

The owner wants to try a change in a browser before merging it (2026-12-22).
So `.github/workflows/preview.yml` deploys each pull request as a Cloudflare
Worker Preview, a copy of the site at
`https://pr-<number>-rizume.sugyan.workers.dev`, and links it in a comment. A
push updates it, and closing the pull request deletes it. Worker Previews are
in open beta (since September 2026).

- **Nothing of the real site's:** a preview inherits no var, binding or secret
  from production. It gets those of `[previews]` in `wrangler.toml` and those
  the workflow makes for it.
- **A database for each pull request:** pull requests may bring migrations,
  which would collide in a shared one. A push that changes the migrations
  starts with a new database, and any other push keeps what is there.
- **Data to look at:** daily-gen makes puzzles for the preview alone, so it
  can't give away the real ones (5.4). `scripts/sample-data.sql` adds past
  days, made-up players and puzzles of free play, or the archive, the
  leaderboards and free play would be empty. No workflow checks the puzzles that
  somebody makes there (3.4), so nobody else gets them.
- **Bluesky login works,** with keys the workflow makes at the first deploy:
  the client id and redirect are built from the preview's own `PUBLIC_URL`.
  Bluesky has to be able to read the client metadata, so Cloudflare Access
  can't stand in front.
- **Open to everyone,** like the pull requests themselves. Cloudflare asks
  search engines not to list previews.
- **Limits:** the free plan allows 10 databases, the real site's among them,
  so up to 9 pull requests can have a preview at a time. Requests to previews
  count toward the account's daily limits (section 11), and so do the rows
  their databases read and write. On 2026-12-26, eleven pushes read 8.3 million
  rows to fill them, and D1 refused the real site's queries for the rest of the
  day. So `scripts/sample-data.sql` has to read and write little. Filling a new
  database reads about 63,000 rows and writes 5,000, so the limit on writes
  allows about 20 new ones a day. A later push on the same day reads about
  4,300 rows and writes none.

Pull requests from forks have no preview, since GitHub keeps the Cloudflare
token from them. Neither do those that change only documentation.

## 10. Upstream changes

What the engines still lack is in [engine-spec.md](engine-spec.md), section 8.

| Repository         | Change                                                                                                                                                                           | Needed by             |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| sugyan/skyscrapers | Optional: publish the generator WebAssembly as builds that npm can install. Until then, CI builds it with `wasm-pack` from the pinned commit                         | Any time              |
| atrium-rs/atrium   | Keep the app state in the error from `OAuthClient::callback`, as `@atproto/oauth-client` does, so a failed login can go back to the page it started on                           | Any time              |
| atrium-rs/atrium   | Let the client metadata set `client_name`, `tos_uri` and `policy_uri` (and `logo_uri`), which authorization servers show to the player. The Worker adds the first three itself     | Any time              |
| atrium-rs/atrium   | On wasm32, drop the `Send + Sync` bounds on `OAuthClient`'s type parameters, so `SendWrapper` is unnecessary                                                                     | Any time              |
| atrium-rs/atrium   | Document that `getrandom`'s `js` feature is needed when `default-client` is off                                                                                                  | Any time              |
| atrium-rs/atrium   | Consider a crate with a Workers `HttpClient` and D1 stores, extracted from this repository                                                                                       | Any time              |
| atrium-rs/atrium   | atrium-oauth: take a DPoP proof's `jwk` header from the stored JWK's public coordinates, instead of deriving the public key, a P-256 scalar multiplication of 1–2 ms in wasm, for every proof (4.3) | Any time              |
| atrium-rs/atrium   | atrium-api: validate `Did`, `Handle`, `Nsid`, `Datetime`, `Tid` and `RecordKey` without the `regex` crate. It is about 490 KiB of the Worker's 1,713 KiB of wasm code, and each new isolate compiles the expressions again (4.3) | Any time              |
| atrium-rs/atrium   | Optional: let atrium-oauth sign with WebCrypto on wasm32, which would take almost all of the P-256 work out of a login (4.3)                                                      | Any time              |

## 11. Platform limits and budget

Free-plan limits, with estimates for 1,000 daily players who each solve the
three puzzles of one genre. A player who solves those of all four takes about
four times as much of each. Rows read grow faster, since each streak then reads
four times the plays: about 22,000 rows a day for such a player, so 220 of them
reach the limit.

| Resource        | Free limit                             | Estimate                                                                                                        |
| --------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Worker requests | 100,000 per day                        | About 31,000 (around 31 API calls per player, with a visit and three starts; static assets are free)            |
| Worker CPU      | 10 ms per request                      | Typical calls: 1–2 ms locally on a warm isolate, more on a new one. Login: 53 ms on the live site (4.3)         |
| D1 rows written | 100,000 per day                        | About 30,000 (each play writes about seven rows: the play, its index entries and its log; a visit and a start write two each) |
| D1 rows read    | 5,000,000 per day                      | About 3,200,000 at most once each player has a month of plays: the leaderboards read up to 1,800,000 of them, if every player shows their name. Opening a player's page reads about 270 more, and a replay about 20. It grows with their history, since a streak reads up to 400 days of plays (6.4), and a page of records reads them all. The owner's page (6.8) reads about 830,000 each time it is opened, if three times as many people come as play, and 8,500 at 10 players a day |
| D1 storage      | 500 MB per database (5 GB per account) | About 7 KB a player: a log of 1–3 KB for each of three plays (6.2), and the plays' rows, with 0.6 KB for a visit and three starts. About 7 MB a day, which fills the database in about 10 weeks; see below |

The limits are for the whole account, so previews use them up too (9.1). Once
an account has read or written a day's rows, D1 refuses its queries until
midnight UTC.

Workers Paid ($5 a month) raises all of these. It is the first fallback if the
free plan stops being enough.

A full database refuses every write, not only logs: logins, plays and the
daily puzzles would all stop. Replay logs are most of what it holds.

Free play (3.4) adds about 1.4 KB for each new puzzle with its first play, and
0.3 KB for each play after that. A year of 100 players a day, who solve four or
five puzzles each, makes about 160,000 puzzles if every one is new. It makes
about 5,000 if players get each other's first, and 16,000 if they ask for a new
one every tenth time (a simulation). With 500 new ones every day, which is the
limit, free play would add 260 MB a year, and the warning below would come after
14 months.

A new puzzle of free play writes 9 rows, those of its first play and its check
included, and every other play 5. So the limits of a day keep free play to 27,000
rows, and 2 more for each new player. Each run of the check reads every stored
puzzle, and writes up to 2,000 rows after a change to an engine. A page of the
list on `/me` reads 62 rows.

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

Each phase ends with a deploy and a check on the live site.
Phases 0–3 are built and deployed. Phase 4 is under way: the leaderboard, with
the names and icons of players who show them, those players' pages (6.7),
replays (6.3), the archive of past days (3.3) and the puzzles of free play (3.4)
are built.

| Phase                      | Done when                                                                                                     | Decide first                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 0. Foundation (built)      | The current web app (free play) is served by the Worker, `/api/health` responds, and a push to `main` deploys | —                                      |
| 1. Login (built)           | The owner logs in with Bluesky on the deployed site. Login takes more CPU than 10 ms, which the owner accepted (4.3) | —                                |
| 2. Daily puzzles (built)   | Every device gets the same three Skyscrapers puzzles on the same day, and tomorrow's can't be fetched         | —                                      |
| 3. Records (built)         | Plays and move logs are saved; history and streak show correctly over several days                            | —                                      |
| 4. Leaderboard and replays | Another account's play appears in the leaderboard, under the name its player chose (6.7), and its replay plays back | — |
| 5. Launch prep             | Share texts (6.3; built), link cards (3.3; built), privacy and terms pages (3.6; built) and the custom domain (3.2; built) are in place, so the site can be shared | — |

Work that runs alongside the phases: the upstream changes in section 10, and
the genres after Skyscrapers (section 2).

## 13. Open questions

| Question                                                                       | Decide in                           |
| ------------------------------------------------------------------------------ | ----------------------------------- |
| Anti-cheat beyond keeping the solution out of the API, such as confirming on the server that a puzzle was solved step by step by replaying its move log (5.4, 6.1) | Separate work |
| Whether the advanced tier may include Master (5.1). Until then, Expert only    | Before the launch (Phase 5)         |
| Tier filters for extreme puzzles (5.1). Until then, only Zebra Loop's          | Before the launch (Phase 5)         |
| Whether a puzzle that is over gets a walkthrough of its solution. On hold (owner, 2026-12-28): there is more than one way to solve a puzzle, so one of them may not help much | Not needed for the launch |
| Whether some pages get Japanese URLs for search engines (3.5)                  | When searches in Japanese matter    |
| When to offer keeping records in the player's PDS, and its lexicon (4.2)       | After Phase 3                       |
| How a second login provider is linked to a user (4.4)                          | When a second provider is added     |
| A name for players who log in only with Google (6.7). Proposed: none; linking Bluesky or GitHub gives one | When Google is added |
| Whether a genre needs a generator and a logic solver to join the daily puzzles | When a genre without them is chosen |
| Which `daily_puzzles` columns a later genre fills or adds (section 7)          | When such a genre is chosen         |

## 14. Alternatives considered

- **Fly.io** (native Rust and tokio, from $2.19 a month): atrium works
  unchanged there. It is the fallback if Workers doesn't work out.
- **Workers KV for sessions and OAuth state:** the free plan allows only
  1,000 writes a day.
- **A sessions table instead of a signed cookie:** a D1 read on every
  request, and nothing in v1 needs server-side revocation.
- **A public OAuth client:** no key to manage, but a backend should be a
  confidential client, and this project wants to exercise atrium's keyset
  support.
- **Keeping records only in each player's PDS** (2026-12-14): keeping
  anything would need a Bluesky account, which few players have yet, and
  other logins would have nowhere to keep records.
- **Generating daily puzzles in the Worker, or in the browser from a
  server-derived seed:** see 5.2.
- **Other boards for the tiers** (2026-12-26; section 2):
  - 4×4, Easy–Medium for Guchopa 2's beginners, as they had at first: so easy
    that the owner found it dull.
  - 6×6 for Guchopa 3's beginner and intermediate tiers, as they had at first
    (2026-12-28): each line holds only two of each hand, as on 4×4 in Guchopa 2,
    so three in a row can't happen and that rule means nothing. On 9×9, at least
    95 in 100 puzzles have a single solution only because of it. The price is a
    longer puzzle: a beginner fills about 65 cells rather than 29. More hands at
    the start would shorten it, but with 45 cells to fill, two puzzles in three
    don't need the rule either.
  - Hard for Guchopa 3's intermediate tier, as it had on 6×6: on 9×9, such a
    puzzle has twice the cells and more than twice the steps that need Hard
    techniques, which is too long for this tier.
  - 10×10 for Zebra Loop's advanced tier, as it had at first: tight on a
    phone's screen. On one 390 pixels wide, a cell is 30 pixels wide on 10×10,
    34 on 9×9 and 38 on 8×8. The tier shares 8×8 with the intermediate one now,
    but an Expert puzzle has about twice as many steps that need Hard techniques
    or harder ones.
- **guchopa's two games as one genre** (2026-12-27; 3.2), with the number of
  hands as a choice in free play and as tiers of the daily puzzles: records and
  totals by genre would add up two puzzles that have little in common but their
  hands, and a day would have six tiers for one genre and three for the others.
- **`gupa` and `guchopa` as the ids of guchopa's two games** (2026-12-27; 3.2),
  from グーパー and グーチョキパー: old links to `/guchopa` would have led to the
  other game. The owner chose the numbers for now.
- **Other ways to recommend puzzles in free play** (2026-12-29; section 3): a
  mark on the recommended sizes doesn't say which difficulty suits them. The
  three puzzles above a form with everything in sight do, but such a form no
  longer fits on a phone's screen.
- **Other ways to keep free play's puzzles** (2027-01-01; 3.4):
  - Only `?seed=` links, as free play had at first: an engine change gives them
    another puzzle. The whole puzzle in the link would prevent that, but leaves
    no place for everyone's times.
  - Numbers, such as `/skyscrapers/puzzles/672`, after the Endless mode of
    tryhardpuzzles: the owner wants ids that nobody can guess.
  - A stock of puzzles that GitHub Actions makes ahead of time, as it does for
    the daily ones: it would need some for every size, difficulty and kind of
    clues, and most would never be played.
  - Only for players who logged in: the daily puzzles don't ask for that either,
    and the limits protect the database without it.
- **A switch between entries and notes** (2027-01-01), as The New York Times'
  sudoku has it and Guchopa 3 had: the owner keeps losing track of which of the
  two is on. The switch takes up a row of its own, as the notes' buttons do, and
  an advanced Skyscrapers puzzle takes about 12 more taps with it.
- **Other ways to highlight a number in Skyscrapers** (2027-01-01):
  - Only a tap on a number of the board: more than half of the numbers that the
    solver's steps are about aren't on the board yet at that point.
  - The number buttons, while no cell is selected: that invited wrong entries,
    so the player dropped it in June 2026.
  - A button that opens a list of the numbers, as the player had after that: two
    taps instead of one, and a third row with the same numbers.
- **Checking answers and giving hints on the server, so the browser never
  gets the solution** (as tryhardpuzzles.com does): hints would have to fit in
  the Worker's 10 ms of CPU, and the open-source solver lets a determined
  player solve by machine anyway. Leaving the solution out of the API (5.4)
  stops the easy cheat for much less.
- **Other rules for plays with hints or checks** (2026-12-18; 6.3, 6.5, 6.6):
  - Ranking plays with checks but not hints: Check could confirm guesses one
    by one, which on a 4×4 board is faster than solving.
  - Adding time for each hint or check, and ranking everyone: the time would
    differ from the clock, and nothing fixes how much to add. Puzzmo dropped
    its 30 seconds a hint because players disliked the penalty.
  - Ranking everyone, with marks for help: pressing Hint and Apply over and
    over would top the leaderboard.
  - Confirming before the first Check or Hint of a play that can still be
    ranked: the owner turned it down, since it slows down every player who
    wants help. Hiding the buttons serves those who want to stay ranked.
  - Counting only the hints the engine returns: a little finer, but the
    counts would no longer match the buttons pressed.
  - Recording each Start on the server, so a play's timer runs from its first
    Start on any device: a write for every Start, and a second browser gets
    around it all the same.
- **Other ways to hold the puzzle back until Start** (2026-12-23; 6.1):
  showing no part of it, as the page did at first, left the page bare, and
  the owner didn't like it. A modal dialog over the whole page would block its
  links, and would keep a player who solved the puzzle before from everyone's
  times.
- **The result above the board** (2026-12-23; 6.3), as the page showed it at
  first: with everyone's times, it pushed the finished board out of sight.
- **Bringing a play back after a reload** (2026-12-21; 6.6): the browser
  would have to keep its time, counts, log and board until it is sent, and
  the player would need a prop to start from them. The owner doesn't think
  reloads need that much care.
- **Other leaderboards for a few players** (2026-12-22; 6.3): a chart of
  three times looks emptier than a list of them, and so would a page of its
  own for each leaderboard. Times that nobody played, such as a solver's,
  would pass for players.
- **A page a month for the archive** (2026-12-21; 3.3): the newest days would
  split across two pages at the turn of a month, and a month is about 90
  links on a phone's screen.
- **The language in the path, such as `/ja/skyscrapers/…`** (2026-12-21;
  3.5): a shared link would carry the sharer's language to every reader, and
  every page would need a path for each language. Japanese URLs can still
  come later, for the few pages that searches matter for.
- **An i18n library, such as i18next or FormatJS** (2026-12-21; 3.5): a few
  hundred texts don't need its plural rules, message formats or translator
  tools, the dictionaries' types already catch a wrong key or value, and
  every host of a player would have to set it up.
- **A player's translations in its own repository** (2026-12-24; 3.5): a new
  language would need a change, a merge and a build in each of them before
  the site could show it. The owner wants to add one here alone.
- **Other ways to show or hide players** (2026-12-21; 6.7):
  - Names shown from the start, with a line on the login page and a switch in
    `/settings` to hide them: more names on leaderboards, but some players
    would appear without noticing. The owner chose to ask first.
  - Names hidden, with the switch only in `/settings`: the least to build, but
    few names would ever show.
  - A third choice that takes a player's plays off the leaderboard: an
    anonymous entry already tells nothing about its player, and leaving plays
    out would make ranks skip numbers.
  - Nicknames: they need rules against offensive names and impersonation, and
    a way to report them. A Bluesky handle is already public, unique and
    verified. Icons uploaded to Rizume would need the same.
  - A page for a player who hides their name, under some other id: it would
    tie their plays together, which hiding the name is meant to prevent.
  - A player's page at their handle, such as `/players/alice.bsky.social`: a
    handle can change or pass to another account, and other logins have other
    names or none. The public id stays put (6.7).
  - Leaderboards of the players one follows on Bluesky, as Puzzmo moved from
    friend requests to follows in 2026: follows are public, but friends are
    out of v1 (section 2).
  - The settings on `/me`: `/me` is the player's records, and a visitor who
    hasn't played has settings too.
- **Other ways to show icons** (2026-12-22; 6.7):
  - Storing an icon's address at login: it goes stale when the player changes
    the icon, or asks Bluesky not to show the account, and needs a refresh of
    its own. So did an earlier plan to verify handles again after a play,
    which looking up the DID makes unnecessary.
  - Serving the images from the Worker: visitors' browsers wouldn't contact
    Bluesky, but each icon would be a Worker request (section 11), and Rizume
    would hand out copies of players' images itself.
  - Looking players up by handle, which would keep DIDs out of public
    responses: a handle that passed to someone else would bring that person's
    icon.
- **Other times for a replay to open** (2026-12-23; 6.3):
  - The next day, for everyone: nobody could get a puzzle's answer from a
    replay on its day, but those who have just solved it know the answer, and
    would have to come back to compare.
  - Only for those who solved the puzzle, even after its day: a link to a
    replay would open for few of its readers.
- **Other ways to show or hide replays** (2026-12-23; 6.7):
  - Shown until the player hides them, as times are: more to watch at first,
    but players would find their mistakes on show without having been asked.
  - One setting for the name and the replays: a player who likes to be on the
    leaderboard by name may not want to show each wrong turn, and one who
    stays Anonymous may be glad to show a good solve.
- **Other ways to try a pull request** (2026-12-22; 9.1):
  - The preview URLs of uploaded versions (`wrangler versions upload`): they
    run on the real site's database and secrets.
  - One staging site for all pull requests: it shows one at a time, and their
    migrations would collide.
  - A Worker for each pull request: Worker Previews do the same with less to
    set up and to delete.
- **Sample data made once and kept in the repository** (2026-12-26; 9.1): a
  preview would read almost nothing to fill its database, but write as many
  rows, and that limit comes first. The data would have to be made anew for
  each change to a tier's boards and for each new genre, while now a preview's
  past days have the boards of its pull request.
- **Other celebrations of a solved puzzle** (2026-12-23; 6.3):
  - One in each player: no two were alike, one had none, and every new genre
    would need its own.
  - Confetti: too much like tryhardpuzzles.com.
  - A rainbow of light that crosses the window once: it says nothing about the
    site, as its own stamp does.
  - Another stamp (2026-12-24): RIZUME and SOLVED on a square, which needs no
    Japanese, or 理 in seal script (篆書), in 古印体 or as a pen writes it. The
    owner chose the round one with 理 in 楷書.
- **Other forms of the top page's list** (2026-12-24; 3.3):
  - A card for each puzzle, with an icon of a grid as large as its board, as
    the page had it at first: the icon said no more than the size beside it,
    nine filled buttons competed, and the list was longer than a phone's screen.
  - Tiles with a green check and the time, like the archive's: the shortest
    list, but a plain one.
  - A card for each genre, with a picture of a solved board: the top page shows
    the same boards right above, and on a phone the list would be long again.
- **Other forms of a player's records** (2026-12-26; 3.3):
  - The streak on a card of its own, in large type and with the site's stamp on
    each of the last seven days: the owner found it too loud, and a row of
    stamps odd.
  - A card for each genre and day, as the pages had them at first: a day with
    three genres filled a phone's screen, and didn't look like one day.
  - A calendar of the month, or of the year as GitHub has it: nearly empty for
    a new player, and it has no room for the times.
  - A best time beside each total: a tier's boards can change size, and times
    on two sizes don't compare.
  - The streak in every page's header: each page would read up to 400 days of
    plays for it (section 11).
- **Other link cards for a daily puzzle** (2026-12-30; 3.3): the site's stamp
  with the puzzle's date, or that day's board. The Worker would have to write
  the tags of each page, at a request per visit (section 11), and the board
  would be seen before Start (6.1).
- **A row of bars in the share text** (2026-12-30; 6.3), for when in a play its
  moves came: the owner chose the shorter text.
- **A version number for each engine's generator** (until 2027-01-01; 3.4),
  which goes up when a seed makes another puzzle: it can tell that a free play
  link has another puzzle now, but can't bring the old one back. Daily puzzles
  and their replays don't need it, since the puzzles themselves are stored.
- **Players in the genres' own repositories** (until 2026-12-27; 3.2): each
  need of the site took a change, a build and a new pin for every genre, and the
  players still drifted apart. They had little to do with the engines next to
  them: of the 422 commits that changed a player, 6 changed its engine too. One
  document with rules for all players would have worded a need once, but left
  the work in three places.
- **An analytics service for the numbers in `/admin`** (2026-12-26; 6.8): the
  database has every play already, while a script in the page misses the
  visitors who block it.
- **Google Analytics for the rest** (2026-12-26; 6.8): it keeps cookies, for which
  a site has to ask visitors from the European Economic Area first.
- **Other names for the tiers** (2026-12-24; 3.5): Starter, Standard and
  Challenge (入門, 標準, 難問), which are about the puzzle and not about the
  person, or Small, Medium and Large (小, 中, 大). The owner kept the names,
  which are much like Minesweeper's Beginner, Intermediate and Expert.

## 15. References

- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Static assets configuration: https://developers.cloudflare.com/workers/static-assets/binding/
- Static assets billing: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- Worker Previews: https://developers.cloudflare.com/workers/previews/
- D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- D1 past the free plan's daily limits: https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/
- D1 indexes and rows read: https://developers.cloudflare.com/d1/best-practices/use-indexes/
- D1 Time Travel, how long backups are kept: https://developers.cloudflare.com/d1/reference/time-travel/
- Workers Logs, how long they are kept: https://developers.cloudflare.com/workers/observability/logs/workers-logs/
- Cloudflare Web Analytics, FAQ: https://developers.cloudflare.com/web-analytics/faq/
- Cloudflare Web Analytics, its settings: https://developers.cloudflare.com/web-analytics/get-started/
- Cloudflare Web Analytics, on by default for free domains: https://blog.cloudflare.com/the-rum-diaries-enabling-web-analytics-by-default
- Custom domains for Workers: https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- Workers Cache API, and where it works: https://developers.cloudflare.com/workers/runtime-apis/cache/
- Google Analytics, consent in the European Economic Area: https://support.google.com/analytics/answer/14009343
- KV pricing: https://developers.cloudflare.com/kv/platform/pricing/
- atrium: https://github.com/atrium-rs/atrium
- skyscrapers: https://github.com/sugyan/skyscrapers
- NYT Crossword help (Check, Reveal and streaks): https://thenewyorktimeshelpcenter.helpjuice.com/360052406391-The-New-York-Times-Crossword-Puzzle
- Puzzmo, "Hints v2: Moving from a time penalty to a cooldown period": https://blog-puzzmo-com-staging.vercel.app/posts/2024/07/22/hints-v2
- Puzzmo, "Follows Not Friends": https://blog.puzzmo.com/posts/2026/02/06/follows-not-friends
- Bluesky, API hosts and which endpoints need a login: https://bsky.network/docs/api-directory
- Bluesky, visibility preferences (`!no-unauthenticated`): https://bsky.network/docs/about-bluesky-content/visibility-preferences/
- Bluesky, terms of service (rights to user content): https://bsky.social/about/support/tos
- Limits on liability in terms of use (Consumer Contract Act, Article 8), in Japanese: https://www.businesslawyers.jp/articles/1370
- Changes to terms of use (Civil Code, Article 548-4), in Japanese: https://www.businesslawyers.jp/articles/940
- EDPB, data protection by design and by default (GDPR Article 25), at a glance: https://www.edpb.europa.eu/system/files/2026-11/edpb-guidelines-at-a-glance-gdpr-data-protection-design-default_en.pdf
- Google, managing multi-regional and multilingual sites: https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- Google, locale-adaptive pages: https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages
