-- Migration number: 0006 	 2026-12-22T02:00:00.000Z
--
-- What players show others (docs/design.md, sections 6.7 and 7).

-- 1: others see the player's name and icon. 0: they see Anonymous. NULL: the
-- player hasn't chosen yet, and others see Anonymous.
ALTER TABLE users ADD COLUMN show_name INTEGER;
-- The id that others know the player by while they show their name, issued
-- when they first choose and kept from then on. Never the user id, which
-- only the session cookie carries.
ALTER TABLE users ADD COLUMN public_id TEXT;
CREATE UNIQUE INDEX users_public_id ON users (public_id)
  WHERE public_id IS NOT NULL;
