-- Migration number: 0003 	 2026-12-14T01:30:00.000Z
--
-- Players and Bluesky login (docs/design.md, sections 4 and 7).

-- One row per player. Every visitor gets a user id in the session cookie
-- without signing up, but the row is created lazily, at the first login (and
-- from Phase 3, the first play submission), so one-off visits write nothing.
CREATE TABLE users (
  id         TEXT PRIMARY KEY,            -- uid from the session cookie
  created_at INTEGER NOT NULL,            -- epoch ms
  updated_at INTEGER NOT NULL
);

-- The accounts a player logs in with. Phase 1 has one provider, `atproto`
-- (Bluesky and every other AT Protocol service); Google and GitHub may follow.
-- An account belongs to one user, and a user has at most one account per
-- provider.
CREATE TABLE identities (
  provider   TEXT NOT NULL,               -- 'atproto'
  subject    TEXT NOT NULL,               -- the account's permanent id; atproto: its DID
  user_id    TEXT NOT NULL REFERENCES users (id),
  handle     TEXT,                        -- atproto: the handle, if verified at the last login
  created_at INTEGER NOT NULL,            -- epoch ms
  updated_at INTEGER NOT NULL,            -- the last login
  PRIMARY KEY (provider, subject)
);
-- A user's identities, for /api/me and login.
CREATE UNIQUE INDEX identities_user ON identities (user_id, provider);

-- atrium's StateStore: a login in progress, kept from /oauth/login until
-- /oauth/callback, for at most 10 minutes.
CREATE TABLE oauth_states (
  key        TEXT PRIMARY KEY,
  data       TEXT NOT NULL,               -- JSON of atrium's InternalStateData
  expires_at INTEGER NOT NULL             -- epoch ms
);
-- Each login deletes the expired states, reading only them.
CREATE INDEX oauth_states_expiry ON oauth_states (expires_at);
