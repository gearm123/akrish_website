-- What a change did, in words for the activity log, and a fingerprint of what it left, so that undo
-- does not overwrite something changed since from another screen. Safe to run twice.
ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS changes json, ADD COLUMN IF NOT EXISTS after_hash text;
