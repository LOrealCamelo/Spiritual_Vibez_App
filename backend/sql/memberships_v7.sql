-- Additive community profile and social features. No existing messages or accounts are removed.
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS tagline TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS mood TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS about_me TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS who_to_meet TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS interests_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS profile_theme TEXT NOT NULL DEFAULT 'cosmic';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS profile_custom_css TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS song_url TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS song_title TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS song_artist TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS song_art_url TEXT NOT NULL DEFAULT '';
ALTER TABLE chat_profiles ADD COLUMN IF NOT EXISTS updated_at BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS friendships (
 user_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 friend_user_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted')),
 top_8_rank INTEGER CHECK(top_8_rank BETWEEN 1 AND 8 OR top_8_rank IS NULL),
 created_at BIGINT NOT NULL,
 updated_at BIGINT NOT NULL,
 PRIMARY KEY(user_id,friend_user_id),
 CHECK(user_id <> friend_user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS friendships_top8_unique ON friendships(user_id,top_8_rank) WHERE top_8_rank IS NOT NULL;
CREATE INDEX IF NOT EXISTS friendships_incoming ON friendships(friend_user_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS friendships_outgoing ON friendships(user_id,status,created_at DESC);

CREATE TABLE IF NOT EXISTS user_blocks (
 blocker_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 blocked_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 created_at BIGINT NOT NULL,
 PRIMARY KEY(blocker_id,blocked_id),
 CHECK(blocker_id <> blocked_id)
);
CREATE TABLE IF NOT EXISTS profile_comments (
 id TEXT PRIMARY KEY,
 profile_owner_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 commenter_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 body TEXT NOT NULL,
 created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS profile_comments_recent ON profile_comments(profile_owner_id,created_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS community_bulletins (
 id TEXT PRIMARY KEY,
 user_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 body TEXT NOT NULL,
 created_at BIGINT NOT NULL,
 expires_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS community_bulletins_expiry ON community_bulletins(expires_at DESC);
CREATE TABLE IF NOT EXISTS direct_messages (
 id TEXT PRIMARY KEY,
 sender_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 recipient_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 body TEXT NOT NULL,
 created_at BIGINT NOT NULL,
 read_at BIGINT,
 CHECK(sender_id <> recipient_id)
);
CREATE INDEX IF NOT EXISTS direct_messages_inbox ON direct_messages(recipient_id,created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS direct_messages_outbox ON direct_messages(sender_id,created_at DESC,id DESC);

CREATE TABLE IF NOT EXISTS profile_favorites (
 user_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 favorite_user_id BIGINT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
 created_at BIGINT NOT NULL,
 PRIMARY KEY(user_id,favorite_user_id),
 CHECK(user_id <> favorite_user_id)
);
CREATE INDEX IF NOT EXISTS profile_favorites_recent ON profile_favorites(user_id,created_at DESC);
