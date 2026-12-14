-- Add room support without dropping or rewriting existing messages.
ALTER TABLE chat_messages ADD COLUMN room_id TEXT NOT NULL DEFAULT 'general';
CREATE INDEX IF NOT EXISTS chat_messages_room_recent ON chat_messages(room_id, created_at DESC, id DESC);
