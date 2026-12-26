-- What a change replaced, so that the last one of each item can be undone.
ALTER TABLE activity_log ADD COLUMN item_type text, ADD COLUMN item_id text, ADD COLUMN before json;
CREATE INDEX activity_log_item ON activity_log (item_type, item_id, id DESC);
