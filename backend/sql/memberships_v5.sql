CREATE TABLE IF NOT EXISTS chat_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES members(id),
  display_name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES chat_profiles(user_id),
  body TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS chat_messages_recent ON chat_messages(created_at DESC, id DESC);
