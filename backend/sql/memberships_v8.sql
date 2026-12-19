-- Preserve existing gift records while adding an owner-only recipient label.
ALTER TABLE gifts ADD COLUMN IF NOT EXISTS recipient_name TEXT NOT NULL DEFAULT '';
