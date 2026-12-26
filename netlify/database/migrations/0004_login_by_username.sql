-- Log in by username; no one-time links.
ALTER TABLE users ADD COLUMN username text UNIQUE;

-- The login library needs this table; nothing of ours uses it any more.
ALTER TABLE one_time_links RENAME TO verifications;
ALTER INDEX one_time_links_identifier RENAME TO verifications_identifier;
DELETE FROM verifications;

-- Which of the ready users were already made, so that a removed one does not come back.
CREATE TABLE ready_users (username text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now());
