-- Migration number: 0010 	 2026-12-26T14:30:00.000Z
--
-- The plays of the latest days (docs/design.md, sections 6.8 and 7).

-- The owner's page counts the plays of the last 30 days by the day on which
-- they were stored. Without this index it would read every play there is.
CREATE INDEX plays_created ON plays (created_at);
